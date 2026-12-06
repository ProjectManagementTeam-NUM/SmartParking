import { describe, expect, it } from "vitest";
import { INITIAL_SCENE_SLOTS } from "../data/demoParking";
import { calculateParkingPath, findAvailableSlot } from "./parkingPath";

describe("parking path", () => {
  it("selects the preferred available slot", () => {
    expect(findAvailableSlot(INITIAL_SCENE_SLOTS)?.id).toBe("P7");
  });

  it("falls back to the first available slot", () => {
    const slots = INITIAL_SCENE_SLOTS.map((slot) => slot.id === "P7" ? { ...slot, status: "occupied" as const } : slot);
    expect(findAvailableSlot(slots)?.id).toBe("P2");
  });

  it("returns no target when every slot is occupied", () => {
    const slots = INITIAL_SCENE_SLOTS.map((slot) => ({ ...slot, status: "occupied" as const }));
    expect(findAvailableSlot(slots)).toBeNull();
  });

  it("creates a route ending at the selected slot", () => {
    const target: [number, number, number] = [1.25, 0, 2.65];
    const path = calculateParkingPath(target);
    expect(path).toHaveLength(4);
    expect(path.at(-1)).toEqual([1.25, 0.31, 2.65]);
  });
});
