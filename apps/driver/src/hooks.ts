import { useEffect, useState, useSyncExternalStore } from "react";
import type { Position } from "./nearby";

const PARKING_ROUTE = /^#\/parking\/([^/]+)$/;

export function parkingHref(id: string): string {
  return `#/parking/${encodeURIComponent(id)}`;
}

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

/** The parking opened via `#/parking/<id>`, or null on the list. Hash keeps the phone's back button working. */
export function useSelectedParkingId(): string | null {
  const hash = useSyncExternalStore(subscribeToHash, () => window.location.hash);
  const match = PARKING_ROUTE.exec(hash);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]!);
  } catch {
    return null;
  }
}

/** The driver's position, or null until (and unless) the browser grants geolocation. */
export function useGeolocation(): Position | null {
  const [position, setPosition] = useState<Position | null>(null);

  useEffect(() => {
    if (!("geolocation" in navigator)) return;
    let cancelled = false;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!cancelled) setPosition({ lat: coords.latitude, lng: coords.longitude });
      },
      () => {
        // Denied or unavailable: the list keeps its fixed order.
      },
      { maximumAge: 60_000, timeout: 10_000 },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  return position;
}

/** Whole seconds since `timestamp`, re-rendering every second. */
export function useSecondsSince(timestamp: number): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return Math.max(0, Math.round((now - timestamp) / 1000));
}
