import { describe, expect, it } from "vitest";
import { slotRows } from "./slot-rows";

const labels = (rows: ReturnType<typeof slotRows<{ label: string }>>) =>
  rows.map(([left, right]) => [left?.label ?? null, right?.label ?? null]);

describe("slotRows", () => {
  it("places site A like the stickers: gate row first, [left, right]", () => {
    const slots = ["A-04", "A-05", "A-01", "A-02", "A-03", "A-06"].map((label) => ({ label }));
    expect(labels(slotRows("A", slots))).toEqual([
      ["A-03", "A-06"],
      ["A-02", "A-05"],
      ["A-01", "A-04"],
    ]);
  });

  it("adds unknown labels after the layout instead of dropping them", () => {
    const slots = ["B-02", "B-07", "X1"].map((label) => ({ label }));
    expect(labels(slotRows("B", slots))).toEqual([
      ["B-02", null],
      ["B-07", "X1"],
    ]);
  });

  it("falls back to label order, two per row, for a site without a layout", () => {
    const slots = ["C3", "C1", "C2"].map((label) => ({ label }));
    expect(labels(slotRows("C", slots))).toEqual([
      ["C1", "C2"],
      ["C3", null],
    ]);
  });
});
