import type { Slot, SlotState } from "@smart-parking/shared";
import { useTranslation } from "react-i18next";

const styles: Record<SlotState, string> = {
  FREE: "border-free bg-free/10 text-free",
  OCCUPIED: "border-occupied bg-occupied/10 text-occupied",
  UNKNOWN: "border-unknown bg-unknown/10 text-slate-500",
};

export interface SlotBadgeProps {
  slot: Pick<Slot, "label" | "state">;
  /** Highlights the slot the driver should take. */
  suggested?: boolean;
}

export function SlotBadge({ slot, suggested = false }: SlotBadgeProps) {
  const { t } = useTranslation();
  return (
    <div
      role="group"
      aria-label={slot.label}
      data-state={slot.state}
      data-suggested={suggested}
      className={`flex aspect-square flex-col items-center justify-center rounded-xl border-2 p-2 text-center ${styles[slot.state]} ${suggested ? "ring-4 ring-free/40" : ""}`}
    >
      <span className="text-xl font-bold">{slot.label}</span>
      <span className="text-xs font-medium">{t(`slot.state.${slot.state}`)}</span>
      {suggested && (
        <span className="mt-1 rounded-full bg-free px-2 py-0.5 text-[11px] font-semibold text-white">
          {t("slot.suggested")}
        </span>
      )}
    </div>
  );
}
