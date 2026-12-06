import { describe, expect, it } from "vitest";
import { INITIAL_ANIMATION_STATE, parkingAnimationReducer } from "./useParkingAnimation";

describe("parking animation reducer", () => {
  it("moves through search, recommendation, driving and parked stages", () => {
    const scanning = parkingAnimationReducer(INITIAL_ANIMATION_STATE, { type: "search" });
    const recommended = parkingAnimationReducer(scanning, { type: "recommend", slotId: "P7" });
    const driving = parkingAnimationReducer(recommended, { type: "drive" });
    const parked = parkingAnimationReducer(driving, { type: "park" });

    expect(scanning.stage).toBe("scanning");
    expect(recommended.selectedSlotId).toBe("P7");
    expect(driving.stage).toBe("driving");
    expect(parked.stage).toBe("parked");
  });

  it("toggles a slot only when the animation is idle", () => {
    const toggled = parkingAnimationReducer(INITIAL_ANIMATION_STATE, { type: "toggle-slot", slotId: "P2" });
    const scanning = parkingAnimationReducer(INITIAL_ANIMATION_STATE, { type: "search" });
    const ignored = parkingAnimationReducer(scanning, { type: "toggle-slot", slotId: "P2" });

    expect(toggled.slots.find((slot) => slot.id === "P2")?.status).toBe("occupied");
    expect(ignored).toBe(scanning);
  });

  it("restores the complete initial demo state", () => {
    const changed = parkingAnimationReducer(INITIAL_ANIMATION_STATE, { type: "search" });
    expect(parkingAnimationReducer(changed, { type: "reset" })).toEqual(INITIAL_ANIMATION_STATE);
  });
});
