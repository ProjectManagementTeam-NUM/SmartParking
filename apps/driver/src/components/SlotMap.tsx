import type { ParkingStatus, Slot } from "@smart-parking/shared";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { AccessibleMark } from "./AccessibleMark";
import { slotRows } from "./slot-rows";
import { SlotTile } from "./SlotTile";
import { SourceTag } from "./SourceTag";

export interface SlotMapProps {
  parkingId: string;
  slots: readonly Slot[];
  status: ParkingStatus;
  hasGate: boolean;
  targetId: string | null;
  onPick: (slotId: string) => void;
}

function Lane({ letter, row, rows }: { letter: string; row: number; rows: number }) {
  const middle = row === Math.floor((rows - 1) / 2);
  return (
    <li aria-hidden="true" className="relative flex items-center justify-center">
      <span className="absolute inset-y-0 left-1/2 border-l-2 border-dashed border-line-strong" />
      {middle && (
        <span className="relative flex flex-col items-center rounded-ds-sm bg-subtle px-1 py-1.5 text-h3 leading-6 font-semibold text-ink-muted">
          {letter}
          <span className="text-body-m">↓</span>
        </span>
      )}
    </li>
  );
}

/**
 * The site as built on the model, seen from above: the gate at the start of the entry lane (top),
 * cars drive down the lane, bays on its left and right (SITE_LAYOUT).
 */
export function SlotMap({ parkingId, slots, status, hasGate, targetId, onPick }: SlotMapProps) {
  const { t } = useTranslation();
  const rows = slotRows(parkingId, slots);
  const full = status === "FULL";

  return (
    <section
      aria-labelledby="slot-map-title"
      className="flex flex-col gap-3 rounded-ds-lg border border-line bg-surface p-4 shadow-e1"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="slot-map-title" className="text-h4 font-semibold text-ink">
          {t("driver.slotMap")}
        </h3>
        <div className="flex items-center gap-1.5">
          <SourceTag source="LIVE" />
          <SourceTag source="SIMULATED" />
          <AccessibleMark />
        </div>
      </div>
      <div className="perspective-[1100px]">
        <div className="mx-auto max-w-[560px] origin-top transform-3d rotate-x-[18deg]">
          <div className="flex flex-col gap-2 rounded-[14px] bg-subtle px-2.5 pt-2.5 pb-3">
            {hasGate && (
              <div className="grid grid-cols-[1fr_52px_1fr] items-center gap-x-1">
                <span
                  className={`col-span-1 col-start-1 text-right text-label-s font-medium ${full ? "text-occupied-text" : "text-ink-muted"}`}
                >
                  {t(full ? "gate.closedFull" : "gate.label")}
                </span>
                <span
                  aria-hidden="true"
                  className={`mx-auto h-1.5 w-10 rounded-[3px] ${full ? "bg-barrier" : "bg-navy-900"}`}
                />
              </div>
            )}
            <ul
              aria-label={t("driver.slots")}
              className="grid grid-cols-[1fr_52px_1fr] gap-x-1 gap-y-1.5"
            >
              {rows.map(([left, right], index) => (
                <Fragment key={index}>
                  {[left, right].map((slot, column) => {
                    const cell = slot ? (
                      <li key={slot.id} className={column === 1 ? "col-start-3" : ""}>
                        <SlotTile
                          slot={slot}
                          side={column === 0 ? "left" : "right"}
                          target={slot.id === targetId}
                          onPick={slot.state === "FREE" ? () => onPick(slot.id) : undefined}
                        />
                      </li>
                    ) : (
                      <li
                        key={`empty-${column}`}
                        aria-hidden="true"
                        className={column === 1 ? "col-start-3" : ""}
                      />
                    );
                    return column === 0 ? (
                      <Fragment key="left">
                        {cell}
                        <Lane letter={parkingId} row={index} rows={rows.length} />
                      </Fragment>
                    ) : (
                      cell
                    );
                  })}
                </Fragment>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
