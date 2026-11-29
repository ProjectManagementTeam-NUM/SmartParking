import { ApiError } from "@smart-parking/api-client";
import { useParking, useParkings } from "@smart-parking/api-client/react";
import { suggestSlot, type ParkingSummary } from "@smart-parking/shared";
import { SlotBadge, StatusPill } from "@smart-parking/ui";
import { useTranslation } from "react-i18next";
import { parkingHref } from "./hooks";
import { pickAlternative, type Position } from "./nearby";

function FullBanner({ name, alternative }: { name: string; alternative: ParkingSummary | null }) {
  const { t } = useTranslation();
  return (
    <div role="alert" className="space-y-2 rounded-xl bg-occupied/10 p-4 text-occupied">
      <p className="font-semibold">{t("driver.fullTitle", { name })}</p>
      {alternative ? (
        <>
          <p className="text-sm text-slate-700">
            {t("driver.fullSuggest", { name: alternative.name, free: alternative.freeCount })}
          </p>
          <a
            href={parkingHref(alternative.id)}
            className="block rounded-lg bg-brand px-4 py-3 text-center font-semibold text-white"
          >
            {t("driver.fullSwitch", { name: alternative.name })}
          </a>
        </>
      ) : (
        <p className="text-sm text-slate-700">{t("driver.fullNoAlternative")}</p>
      )}
    </div>
  );
}

export function ParkingDetail({ id, position }: { id: string; position: Position | null }) {
  const { t } = useTranslation();
  const parking = useParking(id);
  const parkings = useParkings();

  const back = (
    <a href="#/" className="inline-block text-sm font-semibold text-brand">
      ← {t("driver.back")}
    </a>
  );

  if (parking.isPending) {
    return (
      <>
        {back}
        <p className="text-slate-500">{t("common.loading")}</p>
      </>
    );
  }
  if (parking.isError) {
    const notFound = parking.error instanceof ApiError && parking.error.status === 404;
    return (
      <>
        {back}
        <p role="alert" className="rounded-lg bg-occupied/10 p-3 text-occupied">
          {t(notFound ? "driver.notFound" : "common.error")}
        </p>
      </>
    );
  }

  const { data } = parking;
  const suggestedId = suggestSlot(data.slots);

  return (
    <>
      {back}
      <section aria-label={data.name} className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">{data.name}</h2>
            <p className="text-sm text-slate-500">{data.address}</p>
          </div>
          <StatusPill status={data.status} />
        </div>
        <p className="text-3xl font-bold tabular-nums">
          {t("parking.free", { free: data.freeCount, total: data.totalCount })}
        </p>

        {data.status === "FULL" && (
          <FullBanner
            name={data.name}
            alternative={pickAlternative(parkings.data ?? [], data.id, position)}
          />
        )}

        <ul aria-label={t("driver.slots")} className="grid grid-cols-3 gap-2">
          {data.slots.map((slot) => (
            <li key={slot.id}>
              <SlotBadge slot={slot} suggested={slot.id === suggestedId} />
            </li>
          ))}
        </ul>

        {data.gate && (
          <p className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
            <span className="text-slate-500">{t("gate.label")}</span>
            <span className="font-semibold" data-gate={data.gate.position}>
              {t(`gate.position.${data.gate.position}`)}
            </span>
          </p>
        )}
      </section>
    </>
  );
}
