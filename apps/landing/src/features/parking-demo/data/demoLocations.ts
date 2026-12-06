import { SENSOR_NO, type Slot, type SlotSource, type SlotState } from "@smart-parking/shared";
import type { DemoLocationId, DemoParkingLocations } from "../types";

const STICKER_LABELS = {
  A: ["A-04", "A-05", "A-01", "A-02", "A-03", "A-06"],
  B: ["B-02", "B-01", "B-03", "B-04", "B-05", "B-06"],
} as const;

// Offline fallback = the REQ-17 moment on the physical model: fixed bays hold toy cars,
// sensor bays A-04/A-05 are free, and the first car has just taken B-02 (B is FULL).
const FREE_LABELS = new Set(["A-04", "A-05"]);

function makeSlot(locationId: DemoLocationId, index: number, label: string): Slot {
  const source: SlotSource = label in SENSOR_NO ? "LIVE" : "SIMULATED";
  const state: SlotState = FREE_LABELS.has(label) ? "FREE" : "OCCUPIED";

  return {
    id: `${locationId}${index + 1}`,
    parkingId: locationId,
    label,
    state,
    source,
    deviceId: source === "LIVE" ? `esp32-${locationId.toLowerCase()}` : "simulator",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

function makeLocation(locationId: DemoLocationId): readonly Slot[] {
  return STICKER_LABELS[locationId].map((label, index) => makeSlot(locationId, index, label));
}

export const DEMO_LOCATIONS: DemoParkingLocations = {
  A: makeLocation("A"),
  B: makeLocation("B"),
};

export const DEMO_LOCATION_IDS = ["A", "B"] as const;
export const INITIAL_DEMO_LOCATION = "B" as const;
