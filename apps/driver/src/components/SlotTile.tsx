import { ACCESSIBLE_LABELS, SENSOR_NO, type Slot, type SlotState } from "@smart-parking/shared";
import { useTranslation } from "react-i18next";
import carUrl from "../assets/car.svg";
import { AccessibleMark } from "./AccessibleMark";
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

/** Bays face the lane, so cars sit across the tile, nose away from the lane. */
function Bay({ state, target, side }: { state: SlotState; target: boolean; side: Side }) {
  if (state === "OCCUPIED") {
    return (
      <img
        src={carUrl}
        alt=""
        width={30}
        height={46}
        className={side === "left" ? "-rotate-90" : "rotate-90"}
      />
    );
  }
  if (state === "UNKNOWN") {
    return <span className="text-h3 font-semibold text-unknown-text">?</span>;
  }
  return (
    <span
      className={`flex h-8 w-[46px] items-center justify-center rounded-lg border-[1.5px] border-dashed text-body-s font-medium ${target ? "border-blue-600 text-blue-600" : "border-free text-free-text"}`}
    >
      P
    </span>
  );
}

export type Side = "left" | "right";

export interface SlotTileProps {
  slot: Pick<Slot, "id" | "label" | "state" | "source">;
  /** Which side of the entry lane the bay is on. */
  side?: Side;
  /** The slot the driver is being sent to (suggested, or picked on the map). */
  target?: boolean;
  /** Set for FREE slots the driver may pick instead of the suggestion. */
  onPick?: () => void;
}

/** One parking slot. FREE green, OCCUPIED red, UNKNOWN grey (device offline > 15 s). */
export function SlotTile({ slot, side = "left", target = false, onPick }: SlotTileProps) {
  const { t } = useTranslation();
  const accessible = ACCESSIBLE_LABELS.includes(slot.label);
  const label = [
    slot.label,
    t(`slot.state.${slot.state}`),
    ...(accessible ? [t("slot.accessible")] : []),
  ].join(", ");
  const body = (
    <>
      <span className="flex w-full flex-wrap items-center justify-between gap-1">
        <span className="flex items-center gap-1">
          <span className="text-h4 font-semibold text-ink">{slot.label}</span>
          {accessible && <AccessibleMark />}
        </span>
        <SourceTag source={slot.source} sensorNo={SENSOR_NO[slot.label]} />
      </span>
      <span className="flex min-h-[34px] w-full flex-1 items-center justify-center">
        <Bay state={slot.state} target={target} side={side} />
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
  const className = `flex h-full min-h-[112px] w-full flex-col items-start gap-1 rounded-ds-md ${
    target ? "border-2 border-blue-600 bg-free-bg p-[9px]" : `${tileStyles[slot.state]} p-2.5`
  }`;
  const data = { "data-state": slot.state, "data-target": target, "data-label": slot.label };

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
