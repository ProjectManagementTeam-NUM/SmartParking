import { useReducer } from "react";
import { DEMO_LOCATIONS, INITIAL_DEMO_LOCATION } from "../data/demoLocations";
import type { DemoLocationId, DemoParkingSlot } from "../types";

type DemoAction = { type: "select"; locationId: DemoLocationId } | { type: "reset" };

export function parkingDemoReducer(_: DemoLocationId, action: DemoAction): DemoLocationId {
  return action.type === "reset" ? INITIAL_DEMO_LOCATION : action.locationId;
}

export function countAvailableSlots(slots: readonly DemoParkingSlot[]) {
  return slots.filter((slot) => slot.status !== "occupied").length;
}

export function useParkingDemo() {
  const [selectedLocationId, dispatch] = useReducer(parkingDemoReducer, INITIAL_DEMO_LOCATION);
  const slots = DEMO_LOCATIONS[selectedLocationId];
  const availableCount = countAvailableSlots(slots);

  return {
    selectedLocationId,
    slots,
    availableCount,
    occupiedCount: slots.length - availableCount,
    selectLocation: (locationId: DemoLocationId) => dispatch({ type: "select", locationId }),
    resetDemo: () => dispatch({ type: "reset" }),
  };
}
