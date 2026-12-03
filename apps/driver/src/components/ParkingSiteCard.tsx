import type { ParkingSummary, Slot } from "@smart-parking/shared";
import { StatusPill } from "@smart-parking/ui";
import { useTranslation } from "react-i18next";
import { formatDistance } from "../format";
import { slotColor } from "./StatusDot";

export function sortSlots<T extends Pick<Slot, "label">>(slots: readonly T[]): T[] {
  return [...slots].sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
}

export interface ParkingSiteCardProps {
  parking: ParkingSummary;
  /** Undefined while the parking's slots are still loading. */
  slots?: readonly Slot[];
  /** Only when the browser shared the driver's position. */
  distanceKm?: number | null;
}

/** Driver list card for one parking site: free/total, status, distance, 6-slot strip. */
export function ParkingSiteCard({ parking, slots, distanceKm }: ParkingSiteCardProps) {
  const { t } = useTranslation();
  return (
    <article
      aria-label={parking.name}
      className="flex flex-col gap-3.5 rounded-ds-lg border border-line bg-surface p-4 shadow-e1"
    >
      <div className="flex items-center gap-3.5">
        <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-ds-md bg-navy-900 py-2 whitespace-nowrap">
          <span className="text-numeral-l font-bold text-white tabular-nums">
            {parking.freeCount}
          </span>
          <span className="text-label-s font-medium text-ink-ondark">
            {t("driver.freeOf", { total: parking.totalCount })}
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <h3 className="max-w-full text-h4 font-semibold break-words text-ink">{parking.name}</h3>
          <p className="max-w-full text-body-s break-words text-ink-muted">
            {t("driver.address", { address: parking.address })}
          </p>
          <StatusPill status={parking.status} />
        </div>
        {distanceKm != null && (
          <p className="shrink-0 text-body-s font-medium whitespace-nowrap text-ink-muted">
            {formatDistance(t, distanceKm)}
          </p>
        )}
      </div>
      <div aria-hidden="true" className="flex gap-1">
        {slots
          ? sortSlots(slots).map((slot) => (
              <span
                key={slot.id}
                data-state={slot.state}
                className={`h-1.5 flex-1 rounded-[3px] ${slotColor[slot.state]}`}
              />
            ))
          : Array.from({ length: parking.totalCount }, (_, index) => (
              <span key={index} className="h-1.5 flex-1 rounded-[3px] bg-subtle" />
            ))}
      </div>
    </article>
  );
}
