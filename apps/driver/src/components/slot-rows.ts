import { SITE_LAYOUT, type Slot } from "@smart-parking/shared";
import { sortSlots } from "./ParkingSiteCard";

export type SlotRow<T> = [left: T | null, right: T | null];

/**
 * Rows of [left, right] around the entry lane, from the gate inwards, exactly as on the model's
 * stickers (SITE_LAYOUT). Slots whose label the layout does not know (another site, renamed seed)
 * are added after it, two per row, so nothing is ever hidden.
 */
export function slotRows<T extends Pick<Slot, "label">>(
  parkingId: string,
  slots: readonly T[],
): SlotRow<T>[] {
  const byLabel = new Map(slots.map((slot) => [slot.label, slot]));
  const layout = SITE_LAYOUT[parkingId as keyof typeof SITE_LAYOUT] ?? [];
  const rows: SlotRow<T>[] = layout.map(([left, right]) => [
    byLabel.get(left) ?? null,
    byLabel.get(right) ?? null,
  ]);
  const placed = new Set<string>(layout.flat());
  const rest = sortSlots(slots.filter((slot) => !placed.has(slot.label)));
  for (let i = 0; i < rest.length; i += 2) rows.push([rest[i] ?? null, rest[i + 1] ?? null]);
  return rows.filter(([left, right]) => left || right);
}
