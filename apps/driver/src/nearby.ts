import type { ParkingSummary } from "@smart-parking/shared";

export interface Position {
  lat: number;
  lng: number;
}

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle (haversine) distance. Straight line, not driving distance. */
export function distanceKm(from: Position, to: Position): number {
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from.lat)) * Math.cos(toRad(to.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

/** Nearest first when we know where the driver is, otherwise the API order. */
export function sortByDistance<T extends Position>(parkings: readonly T[], from: Position | null) {
  if (!from) return [...parkings];
  return [...parkings].sort((a, b) => distanceKm(from, a) - distanceKm(from, b));
}

/** The nearest site with a free slot (optionally skipping one), or null when everything is full. */
export function pickNearestAvailable(
  parkings: readonly ParkingSummary[],
  from: Position | null,
  excludeId: string | null = null,
): ParkingSummary | null {
  return (
    sortByDistance(parkings, from).find(
      (parking) => parking.id !== excludeId && parking.status === "AVAILABLE",
    ) ?? null
  );
}

/** Where to send a driver whose parking is FULL: the nearest other site with a free slot. */
export function pickAlternative(
  parkings: readonly ParkingSummary[],
  fullId: string,
  from: Position | null,
): ParkingSummary | null {
  return pickNearestAvailable(parkings, from, fullId);
}
