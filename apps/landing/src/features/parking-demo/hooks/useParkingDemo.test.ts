import { describe, expect, it } from "vitest";
import { DEMO_LOCATIONS } from "../data/demoLocations";
import { countAvailableSlots, parkingDemoReducer } from "./useParkingDemo";

describe("parking demo state", () => {
  it("counts available and recommended slots as open", () => {
    expect(countAvailableSlots(DEMO_LOCATIONS.A)).toBe(3);
    expect(countAvailableSlots(DEMO_LOCATIONS.B)).toBe(0);
  });

  it("selects a location and resets to the full location scenario", () => {
    const selected = parkingDemoReducer("B", { type: "select", locationId: "A" });
    expect(selected).toBe("A");
    expect(parkingDemoReducer(selected, { type: "reset" })).toBe("B");
  });
});
