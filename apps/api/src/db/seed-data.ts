import type { Prisma, PrismaClient } from "@prisma/client";
import { hashDeviceKey } from "../domain/device-keys";

export const DEVICE_IDS = ["esp32-a", "esp32-b", "simulator"] as const;
export type DeviceId = (typeof DEVICE_IDS)[number];

const PARKINGS: Prisma.ParkingCreateManyInput[] = [
  {
    id: "A",
    name: "Parking A",
    address: "Sukhbaatar Square, Ulaanbaatar",
    lat: 47.9186,
    lng: 106.9177,
  },
  { id: "B", name: "Parking B", address: "Peace Avenue, Ulaanbaatar", lat: 47.9135, lng: 106.9156 },
];

export interface SeedOptions {
  /**
   * Initial state of SIMULATED slots. Default `FREE`. `OCCUPIED` matches the physical model,
   * where the 9 non-sensor slots hold fixed toy cars, so a site becomes FULL when its live
   * slots fill up and the gate can deny entry.
   */
  simulatedState?: "FREE" | "OCCUPIED";
}

/**
 * Names printed on the physical model's stickers, by slot index (A1…A6, B1…B6). Slot ids stay A1…B6
 * (firmware, protocol and tests use them); screens show the label. A1–A2 and B1 are the HC-SR04
 * slots S1, S2, S3. Placement on the model: SITE_LAYOUT in @smart-parking/shared.
 */
export const STICKER_LABELS = {
  A: ["A-04", "A-05", "A-01", "A-02", "A-03", "A-06"],
  B: ["B-02", "B-01", "B-03", "B-04", "B-05", "B-06"],
} as const;

function slotsFor(
  parkingId: "A" | "B",
  liveCount: number,
  liveDevice: DeviceId,
  simulatedState: "FREE" | "OCCUPIED",
): Prisma.SlotCreateManyInput[] {
  return Array.from({ length: 6 }, (_, index) => {
    const id = `${parkingId}${index + 1}`;
    const live = index < liveCount;
    return {
      id,
      parkingId,
      label: STICKER_LABELS[parkingId][index]!,
      source: live ? "LIVE" : "SIMULATED",
      // Live slots stay UNKNOWN until their ESP32 reports.
      state: live ? "UNKNOWN" : simulatedState,
      deviceId: live ? liveDevice : "simulator",
    };
  });
}

/** Resets the database to the demo baseline. Deletes all existing data. */
export async function seed(
  prisma: PrismaClient,
  keys: Record<DeviceId, string>,
  { simulatedState = "FREE" }: SeedOptions = {},
): Promise<void> {
  await prisma.$transaction([
    prisma.event.deleteMany(),
    prisma.pilotRequest.deleteMany(),
    prisma.gate.deleteMany(),
    prisma.slot.deleteMany(),
    prisma.device.deleteMany(),
    prisma.parking.deleteMany(),
    prisma.parking.createMany({ data: PARKINGS }),
    prisma.device.createMany({
      data: [
        { id: "esp32-a", parkingId: "A", apiKeyHash: hashDeviceKey(keys["esp32-a"]) },
        { id: "esp32-b", parkingId: "B", apiKeyHash: hashDeviceKey(keys["esp32-b"]) },
        { id: "simulator", parkingId: null, apiKeyHash: hashDeviceKey(keys.simulator) },
      ],
    }),
    prisma.slot.createMany({
      data: [
        ...slotsFor("A", 2, "esp32-a", simulatedState),
        ...slotsFor("B", 1, "esp32-b", simulatedState),
      ],
    }),
    prisma.gate.createMany({ data: [{ parkingId: "A" }, { parkingId: "B" }] }),
  ]);
}
