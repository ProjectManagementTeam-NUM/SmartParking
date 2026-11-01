import type { DemoParkingLocations, DemoParkingSlot } from "../types";

const FULL_LOCATION: readonly DemoParkingSlot[] = Array.from({ length: 6 }, (_, index) => ({
  id: index + 1,
  status: "occupied" as const,
}));

export const DEMO_LOCATIONS: DemoParkingLocations = {
  A: [
    { id: 1, status: "occupied" }, { id: 2, status: "available" }, { id: 3, status: "occupied" },
    { id: 4, status: "recommended" }, { id: 5, status: "occupied" }, { id: 6, status: "available" },
  ],
  B: FULL_LOCATION,
};

export const DEMO_LOCATION_IDS = ["A", "B"] as const;
export const INITIAL_DEMO_LOCATION = "B" as const;
