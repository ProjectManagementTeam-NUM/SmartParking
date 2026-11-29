import { useParkingDetails, useParkings } from "@smart-parking/api-client/react";
import type { ParkingSummary } from "@smart-parking/shared";
import { useTranslation } from "react-i18next";
import { ButtonLink } from "./components/Button";
import { Legend } from "./components/Legend";
import { MiniLot } from "./components/MiniLot";
import { ParkingSiteCard } from "./components/ParkingSiteCard";
import { SkeletonCard } from "./components/Skeleton";
import { StatusDot } from "./components/StatusDot";
import { ConnectionBanner, LiveStatus } from "./ConnectionBanner";
import { ErrorState } from "./ErrorState";
import { formatDistance } from "./format";
import { parkingHref, useConnection } from "./hooks";
import { distanceKm, pickNearestAvailable, sortByDistance, type Position } from "./nearby";
import { PageHeader } from "./PageHeader";

function Recommendation({
  parking,
  position,
}: {
  parking: ParkingSummary;
  position: Position | null;
}) {
  const { t } = useTranslation();
  const lines = [
    position &&
      t("driver.recommendAway", { distance: formatDistance(t, distanceKm(position, parking)) }),
    parking.freeCount === 1
      ? t("driver.recommendLastOne")
      : t("driver.recommendFree", { free: parking.freeCount }),
  ].filter(Boolean);

  return (
    <section
      aria-labelledby="recommendation-title"
      className="flex flex-col gap-3 rounded-ds-lg bg-navy-900 p-4 shadow-e2"
    >
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-label-s font-medium text-ink-ondark">{t("driver.recommendLabel")}</p>
          <h2 id="recommendation-title" className="text-h3 font-semibold text-white">
            {parking.name}
          </h2>
          <p className="text-body-s text-ink-ondark">{lines.join(" ")}</p>
        </div>
        <MiniLot />
      </div>
      <ButtonLink variant="inverse" size="md" href={parkingHref(parking.id)} className="w-full">
        {t("driver.recommendView", { name: parking.name })}
      </ButtonLink>
    </section>
  );
}

function Title({ subtitle }: { subtitle?: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-h2 font-semibold text-ink">{t("driver.nearbyTitle")}</h1>
      {subtitle && <p className="text-body-m text-ink-muted">{subtitle}</p>}
    </div>
  );
}

export function ParkingList({ position }: { position: Position | null }) {
  const { t } = useTranslation();
  const parkings = useParkings();
  const connection = useConnection();
  const sorted = parkings.data ? sortByDistance(parkings.data, position) : [];
  const details = useParkingDetails(sorted.map((parking) => parking.id));

  if (parkings.isPending) {
    return (
      <>
        <PageHeader />
        <Title subtitle={t("common.loading")} />
        <div aria-busy="true" className="flex flex-col gap-3.5">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </>
    );
  }
  if (parkings.isError) {
    return (
      <>
        <PageHeader />
        <ErrorState />
      </>
    );
  }

  const live = connection === "live";
  const recommended = live ? pickNearestAvailable(sorted, position) : null;
  const slotsById = new Map(
    sorted.map((parking, index) => [parking.id, details[index]?.data?.slots]),
  );
  const hasUnknown = [...slotsById.values()].some((slots) =>
    slots?.some((slot) => slot.state === "UNKNOWN"),
  );

  return (
    <>
      <PageHeader />
      {live ? (
        <LiveStatus updatedAt={parkings.dataUpdatedAt} />
      ) : (
        <ConnectionBanner state={connection} updatedAt={parkings.dataUpdatedAt} />
      )}
      <Title
        subtitle={
          live ? t(position ? "driver.sortedByDistance" : "driver.sortedDefault") : undefined
        }
      />
      {recommended && <Recommendation parking={recommended} position={position} />}

      {live && (
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-h4 font-semibold text-ink">{t("driver.allParkings")}</h2>
          <p className="text-body-s text-ink-muted">
            {t("driver.siteCount", { count: sorted.length })}
          </p>
        </div>
      )}
      <ul className={`flex flex-col ${live ? "gap-4" : "gap-3 opacity-55"}`}>
        {sorted.map((parking) => (
          <li key={parking.id}>
            <a
              href={parkingHref(parking.id)}
              className="block rounded-ds-lg transition-transform active:scale-[0.99]"
            >
              <ParkingSiteCard
                parking={parking}
                slots={slotsById.get(parking.id)}
                distanceKm={position ? distanceKm(position, parking) : null}
              />
            </a>
          </li>
        ))}
      </ul>

      {live && <Legend />}
      {hasUnknown && (
        <p className="flex gap-2 text-body-s text-ink-muted">
          <span className="pt-1.5">
            <StatusDot state="UNKNOWN" />
          </span>
          {t("driver.unknownNote")}
        </p>
      )}
    </>
  );
}
