import type { SiteId, Slot } from "@smart-parking/shared";

export type DemoLocationId = SiteId;
export type DemoParkingLocations = Record<DemoLocationId, readonly Slot[]>;
