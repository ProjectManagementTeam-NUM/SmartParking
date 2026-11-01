export type DemoLocationId = "A" | "B";
export type ParkingSlotStatus = "available" | "occupied" | "recommended";

export type DemoParkingSlot = {
  id: number;
  status: ParkingSlotStatus;
};

export type DemoParkingLocations = Record<DemoLocationId, readonly DemoParkingSlot[]>;
