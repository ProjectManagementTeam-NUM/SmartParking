/**
 * The physical model, as printed on its stickers. Every screen places slots by `label` with this,
 * so names and positions match the model; slot ids (A1…B6) never appear here.
 *
 * Each site: rows from the gate inwards, each row `[left column, right column]`, with the entry
 * lane between the columns. The gate is at the start of the lane.
 */
export const SITE_LAYOUT = {
  A: [
    ["A-03", "A-06"],
    ["A-02", "A-05"],
    ["A-01", "A-04"],
  ],
  B: [
    ["B-03", "B-06"],
    ["B-02", "B-05"],
    ["B-01", "B-04"],
  ],
} as const satisfies Record<string, readonly (readonly [string, string])[]>;

export type SiteId = keyof typeof SITE_LAYOUT;

/** Accessible (wheelchair) bays, blue on the stickers. */
export const ACCESSIBLE_LABELS: readonly string[] = ["A-03", "A-06", "B-03", "B-06"];

/** Bays with an HC-SR04 sensor (LIVE slots), by label. */
export const SENSOR_NO: Readonly<Record<string, string>> = {
  "A-04": "S1",
  "A-05": "S2",
  "B-02": "S3",
};
