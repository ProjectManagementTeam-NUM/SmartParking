import { useParkings, useRealtimeStatus } from "@smart-parking/api-client/react";
import { ParkingCard } from "@smart-parking/ui";
import { useTranslation } from "react-i18next";
import { parkingHref } from "./hooks";
import { distanceKm, sortByDistance, type Position } from "./nearby";

function Distance({ km }: { km: number }) {
  const { t } = useTranslation();
  const text =
    km < 1
      ? t("driver.distanceM", { value: Math.round(km * 1000) })
      : t("driver.distanceKm", { value: km.toFixed(1) });
  return <p className="px-1 pt-1 text-right text-xs text-slate-500">{text}</p>;
}

export function ParkingList({ position }: { position: Position | null }) {
  const { t } = useTranslation();
  const parkings = useParkings();
  const live = useRealtimeStatus() === "connected";

  if (parkings.isPending) return <p className="text-slate-500">{t("common.loading")}</p>;
  if (parkings.isError) {
    return (
      <p role="alert" className="rounded-lg bg-occupied/10 p-3 text-occupied">
        {t("common.error")}
      </p>
    );
  }

  return (
    <>
      {live && (
        <p className="flex items-center gap-1.5 text-xs font-semibold text-free">
          <span className="size-2 animate-pulse rounded-full bg-free" aria-hidden="true" />
          {t("driver.live")}
        </p>
      )}
      <ul className="space-y-3">
        {sortByDistance(parkings.data, position).map((parking) => (
          <li key={parking.id}>
            <a href={parkingHref(parking.id)} className="block rounded-xl active:opacity-80">
              <ParkingCard parking={parking} />
            </a>
            {position && <Distance km={distanceKm(position, parking)} />}
          </li>
        ))}
      </ul>
    </>
  );
}
