import type { SlotState } from "@smart-parking/shared";

export const slotColor: Record<SlotState, string> = {
  FREE: "bg-free",
  OCCUPIED: "bg-occupied",
  UNKNOWN: "bg-unknown",
};

export function StatusDot({ state }: { state: SlotState }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-2 shrink-0 rounded-full ${slotColor[state]}`}
    />
  );
}
