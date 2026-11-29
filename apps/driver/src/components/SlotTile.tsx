import type { Slot, SlotState } from "@smart-parking/shared";
import { useTranslation } from "react-i18next";
import carUrl from "../assets/car.svg";
import { SourceTag } from "./SourceTag";
import { StatusDot } from "./StatusDot";

const tileStyles: Record<SlotState, string> = {
  FREE: "border border-free bg-free-bg",
  OCCUPIED: "border border-occupied bg-occupied-bg",
  UNKNOWN: "border border-unknown bg-unknown-bg",
};
const stateText: Record<SlotState, string> = {
  FREE: "text-free-text",
  OCCUPIED: "text-occupied-text",
  UNKNOWN: "text-unknown-text",
};

function Bay({ state, target }: { state: SlotState; target: boolean }) {
  if (state === "OCCUPIED") return <img src={carUrl} alt="" width={30} height={46} />;
  if (state === "UNKNOWN") {
    return <span className="text-h3 font-semibold text-unknown-text">?</span>;
  }
  return (
    <span
      className={`flex h-[46px] w-8 items-center justify-center rounded-lg border-[1.5px] border-dashed text-body-s font-medium ${target ? "border-blue-600 text-blue-600" : "border-free text-free-text"}`}
    >
      P
    </span>
  );
}

export interface SlotTileProps {
  slot: Pick<Slot, "id" | "label" | "state" | "source">;
  /** The slot the driver is being sent to (suggested, or picked on the map). */
  target?: boolean;
  /** Set for FREE slots the driver may pick instead of the suggestion. */
  onPick?: () => void;
}

/** One parking slot. FREE green, OCCUPIED red, UNKNOWN grey (device offline > 15 s). */
export function SlotTile({ slot, target = false, onPick }: SlotTileProps) {
  const { t } = useTranslation();
  const label = `${slot.label}, ${t(`slot.state.${slot.state}`)}`;
  const body = (
    <>
      <span className="flex w-full flex-wrap items-center justify-between gap-y-1">
        <span className="text-h4 font-semibold text-ink">{slot.label}</span>
        <SourceTag source={slot.source} />
      </span>
      <span className="flex min-h-0 w-full flex-1 items-center justify-center">
        <Bay state={slot.state} target={target} />
      </span>
      {target ? (
        <span className="w-full rounded-ds-sm bg-blue-600 px-1.5 py-[3px] text-left text-label-s font-medium text-white">
          {t("slot.suggested")}
        </span>
      ) : (
        <span className="flex w-full items-center gap-1.5">
          <StatusDot state={slot.state} />
          <span
            className={`min-w-0 flex-1 text-left text-label-s font-medium ${stateText[slot.state]}`}
          >
            {t(`slot.state.${slot.state}`)}
          </span>
        </span>
      )}
    </>
  );
  const className = `flex h-[132px] w-full flex-col items-start gap-1.5 rounded-ds-md ${
    target ? "border-2 border-blue-600 bg-free-bg p-[9px]" : `${tileStyles[slot.state]} p-2.5`
  }`;
  const data = { "data-state": slot.state, "data-target": target };

  if (onPick) {
    return (
      <button
        type="button"
        aria-label={label}
        aria-pressed={target}
        onClick={onPick}
        className={`${className} cursor-pointer transition-transform active:scale-[0.97]`}
        {...data}
      >
        {body}
      </button>
    );
  }
  return (
    <div role="group" aria-label={label} className={className} {...data}>
      {body}
    </div>
  );
}
