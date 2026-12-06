import type { ParkingSummary } from "@smart-parking/shared";
import { describe, expect, it } from "vitest";
import { distanceKm, pickAlternative, pickNearestAvailable, sortByDistance } from "./nearby";

function parking(id: string, lat: number, freeCount: number): ParkingSummary {
  return {
    id,
    name: `Parking ${id}`,
    address: "x",
    lat,
    lng: 106.9,
    freeCount,
    totalCount: 6,
    status: freeCount > 0 ? "AVAILABLE" : "FULL",
  };
}

const a = parking("A", 47.92, 4);
const b = parking("B", 47.91, 0);
const c = parking("C", 47.9, 2);
const nearC = { lat: 47.899, lng: 106.9 };

describe("distanceKm", () => {
  it("is about 111 km per degree of latitude", () => {
    expect(distanceKm({ lat: 47, lng: 106.9 }, { lat: 48, lng: 106.9 })).toBeCloseTo(111.2, 0);
  });
});

describe("sortByDistance", () => {
  it("keeps the given order without a position", () => {
    expect(sortByDistance([a, b, c], null).map((p) => p.id)).toEqual(["A", "B", "C"]);
  });

  it("puts the nearest parking first", () => {
    expect(sortByDistance([a, b, c], nearC).map((p) => p.id)).toEqual(["C", "B", "A"]);
  });
});

describe("pickAlternative", () => {
  it("skips the full parking itself and other full parkings", () => {
    expect(pickAlternative([a, b, c], "B", null)?.id).toBe("A");
    expect(pickAlternative([a, b, c], "A", null)?.id).toBe("C");
  });

  it("prefers the nearest available parking", () => {
    expect(pickAlternative([a, b, c], "B", nearC)?.id).toBe("C");
  });

  it("returns null when everything else is full", () => {
    expect(pickAlternative([parking("A", 47.92, 0), b], "B", null)).toBeNull();
  });
});

describe("pickNearestAvailable", () => {
  it("recommends the nearest site that has a free slot", () => {
    expect(pickNearestAvailable([a, b, c], nearC)?.id).toBe("C");
    expect(pickNearestAvailable([a, b, c], null)?.id).toBe("A");
  });

  it("returns null when every site is full", () => {
    expect(pickNearestAvailable([b], null)).toBeNull();
  });
});
