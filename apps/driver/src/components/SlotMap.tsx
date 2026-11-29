import type { Gate, ParkingStatus, Slot } from "@smart-parking/shared";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { sortSlots } from "./ParkingSiteCard";
import { SlotTile } from "./SlotTile";
import { SourceTag } from "./SourceTag";

const PER_ROW = 3;

export interface SlotMapProps {
  slots: readonly Slot[];
  status: ParkingStatus;
  gate: Gate | null;
  targetId: string | null;
  onPick: (slotId: string) => void;
}

/** The lot seen from the entrance: rows of 3 bays, an aisle between facing rows, the gate at the bottom. */
export function SlotMap({ slots, status, gate, targetId, onPick }: SlotMapProps) {
  const { t } = useTranslation();
  const sorted = sortSlots(slots);
  const rows: Slot[][] = [];
  for (let i = 0; i < sorted.length; i += PER_ROW) rows.push(sorted.slice(i, i + PER_ROW));

  return (
    <section
      aria-labelledby="slot-map-title"
      className="flex flex-col gap-3 rounded-ds-lg border border-line bg-surface p-4 shadow-e1"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="slot-map-title" className="text-h4 font-semibold text-ink">
          {t("driver.slotMap")}
        </h2>
        <div className="flex items-center gap-1.5">
          <SourceTag source="LIVE" />
          <SourceTag source="SIMULATED" />
        </div>
      </div>
      <div className="relative h-[300px] perspective-[900px]">
        <div className="absolute inset-x-0 top-[-26px] origin-[50%_60%] transform-3d rotate-x-30">
          <div className="flex flex-col rounded-[14px] bg-subtle px-2.5 pt-2.5 pb-3">
            <ul aria-label={t("driver.slots")} className="grid grid-cols-3 gap-x-1">
              {rows.map((row, index) => (
                <Fragment key={index}>
                  {index % 2 === 1 && (
                    <li aria-hidden="true" className="relative col-span-3 h-[34px]">
                      <span className="absolute inset-x-5 top-4 h-0.5 bg-line-strong" />
                    </li>
                  )}
                  {row.map((slot) => (
                    <li key={slot.id}>
                      <SlotTile
                        slot={slot}
                        target={slot.id === targetId}
                        onPick={slot.state === "FREE" ? () => onPick(slot.id) : undefined}
                      />
                    </li>
                  ))}
                </Fragment>
              ))}
            </ul>
            {gate && (
              <div className="flex items-center justify-center gap-1.5 pt-2.5">
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-10 rounded-[3px] ${gate.position === "OPEN" ? "bg-free" : "bg-barrier"}`}
                />
                <span className="text-label-s font-medium text-ink-muted">
                  {t(status === "FULL" ? "gate.closedFull" : "gate.label")}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
