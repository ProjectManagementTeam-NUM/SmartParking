import { describe, expect, it } from "vitest";
import { ACCESSIBLE_LABELS, SENSOR_NO, SITE_LAYOUT, suggestSlot } from "../src";

const all: readonly string[] = Object.values(SITE_LAYOUT).flatMap((rows) => rows.flat());

describe("SITE_LAYOUT", () => {
  it("places 6 unique bays per site, named after the site", () => {
    for (const [site, rows] of Object.entries(SITE_LAYOUT)) {
      const labels = rows.flat();
      expect(labels).toHaveLength(6);
      expect(new Set(labels).size).toBe(6);
      expect(labels.every((label) => label.startsWith(`${site}-`))).toBe(true);
    }
  });

  it("knows every accessible and sensor bay", () => {
    expect([...ACCESSIBLE_LABELS, ...Object.keys(SENSOR_NO)].every((l) => all.includes(l))).toBe(
      true,
    );
    expect(Object.values(SENSOR_NO)).toEqual(["S1", "S2", "S3"]);
  });

  it("works with suggestSlot: sticker labels sort by number", () => {
    const slots = ["A-05", "A-01", "A-04"].map((label, i) => ({
      id: `x${i}`,
      label,
      state: "FREE" as const,
    }));
    expect(suggestSlot(slots)).toBe("x1");
  });
});
