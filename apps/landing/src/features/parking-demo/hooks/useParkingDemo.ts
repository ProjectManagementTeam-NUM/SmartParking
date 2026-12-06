import { useParkingDetails, useParkingRoom, useParkings } from "@smart-parking/api-client/react";
import { suggestSlot, type ParkingSummary, type Slot } from "@smart-parking/shared";
import { useReducer } from "react";
import { DEMO_LOCATIONS, DEMO_LOCATION_IDS, INITIAL_DEMO_LOCATION } from "../data/demoLocations";
import type { DemoLocationId, DemoParkingLocations } from "../types";

type DemoAction = { type: "select"; locationId: DemoLocationId } | { type: "reset" };

export function parkingDemoReducer(_: DemoLocationId, action: DemoAction): DemoLocationId {
  return action.type === "reset" ? INITIAL_DEMO_LOCATION : action.locationId;
}

export function countAvailableSlots(slots: readonly Pick<Slot, "state">[]) {
  return slots.filter((slot) => slot.state === "FREE").length;
}

function fallbackSummaries(): Record<DemoLocationId, ParkingSummary> {
  return Object.fromEntries(
    DEMO_LOCATION_IDS.map((id) => {
      const freeCount = countAvailableSlots(DEMO_LOCATIONS[id]);
      return [
        id,
        {
          id,
          name: `Зогсоол ${id}`,
          address: "Туршилтын байршил",
          lat: 0,
          lng: 0,
          freeCount,
          totalCount: DEMO_LOCATIONS[id].length,
          status: freeCount > 0 ? "AVAILABLE" : "FULL",
        } satisfies ParkingSummary,
      ];
    }),
  ) as Record<DemoLocationId, ParkingSummary>;
}

export function useParkingDemo() {
  const [selectedLocationId, dispatch] = useReducer(parkingDemoReducer, INITIAL_DEMO_LOCATION);
  const parkingsQuery = useParkings();
  const detailQueries = useParkingDetails(DEMO_LOCATION_IDS);
  useParkingRoom("A");
  useParkingRoom("B");

  const isLive = parkingsQuery.isSuccess && detailQueries.every((query) => query.isSuccess);
  const locations: DemoParkingLocations = isLive
    ? {
        A: detailQueries[0].data?.slots ?? [],
        B: detailQueries[1].data?.slots ?? [],
      }
    : DEMO_LOCATIONS;
  const summaries = isLive
    ? {
        A: parkingsQuery.data.find((parking) => parking.id === "A"),
        B: parkingsQuery.data.find((parking) => parking.id === "B"),
      }
    : fallbackSummaries();
  const slots = locations[selectedLocationId];
  const availableCount = summaries[selectedLocationId]?.freeCount ?? countAvailableSlots(slots);
  const totalCount = summaries[selectedLocationId]?.totalCount ?? slots.length;

  return {
    selectedLocationId,
    slots,
    summaries,
    availableCount,
    occupiedCount: slots.filter((slot) => slot.state === "OCCUPIED").length,
    unknownCount: slots.filter((slot) => slot.state === "UNKNOWN").length,
    totalCount,
    recommendedSlotId: suggestSlot(slots),
    isLive,
    isLoading: parkingsQuery.isPending || detailQueries.some((query) => query.isPending),
    selectLocation: (locationId: DemoLocationId) => dispatch({ type: "select", locationId }),
    resetDemo: () => dispatch({ type: "reset" }),
  };
}
