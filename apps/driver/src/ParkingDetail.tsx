import { ApiError } from "@smart-parking/api-client";
import { useParking, useParkingRoom, useParkings } from "@smart-parking/api-client/react";
import { suggestSlot, type Gate, type ParkingSummary, type Slot } from "@smart-parking/shared";
import { StatusPill } from "@smart-parking/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ButtonLink } from "./components/Button";
import { SkeletonCard } from "./components/Skeleton";
import { SlotMap } from "./components/SlotMap";
import { ConnectionBanner } from "./ConnectionBanner";
import { ErrorState } from "./ErrorState";
import { formatDistance, formatTime } from "./format";
import { parkingHref, useConnection } from "./hooks";
import { distanceKm, pickAlternative, type Position } from "./nearby";
import { PageHeader } from "./PageHeader";

function FullAlert({
  name,
  alternative,
  position,
}: {
  name: string;
  alternative: ParkingSummary | null;
  position: Position | null;
}) {
  const { t } = useTranslation();
  const suggestion =
    alternative &&
    (position
      ? t("driver.fullSuggestAway", {
          name: alternative.name,
          free: alternative.freeCount,
          distance: formatDistance(t, distanceKm(position, alternative)),
        })
      : t("driver.fullSuggest", { name: alternative.name, free: alternative.freeCount }));

  return (
    <div
      role="alert"
      className="flex flex-col gap-2.5 rounded-ds-lg border border-occupied bg-occupied-bg p-4"
    >
      <p className="text-h4 font-semibold text-occupied-text">{t("driver.fullTitle", { name })}</p>
      <p className="text-body-s text-ink">
        {suggestion ?? t("driver.fullNoAlternative")} {t("driver.gateWillDeny")}
      </p>
      {alternative && (
        <ButtonLink
          variant="primary"
          size="lg"
          href={parkingHref(alternative.id)}
          className="w-full"
        >
          {t("driver.fullSwitch", { name: alternative.name })}
        </ButtonLink>
      )}
    </div>
  );
}

function SuggestedSlot({
  slot,
  picked,
  chosen,
  onChoose,
}: {
  slot: Slot;
  picked: boolean;
  chosen: boolean;
  onChoose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <section
      aria-labelledby="suggested-title"
      className="flex flex-col gap-2.5 rounded-ds-lg border border-line bg-surface p-4 shadow-e1"
    >
      <div className="flex items-center gap-2.5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-ds-md bg-blue-50 text-h4 font-semibold text-blue-700">
          {slot.label}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 id="suggested-title" className="text-h4 font-semibold text-ink">
            {t(picked ? "driver.pickedTitle" : "driver.suggestedTitle", { label: slot.label })}
          </h2>
          <p className="text-body-s text-ink-muted">
            {t(picked ? "driver.pickedRule" : "driver.suggestedRule")}{" "}
            {t(`driver.sourceRule.${slot.source}`)}
          </p>
        </div>
      </div>
      <div aria-live="polite">
        {chosen ? (
          <p className="flex h-12 items-center justify-center rounded-ds-md bg-free-bg px-4 text-center text-body-s font-medium text-free-text">
            {t("driver.chosen", { label: slot.label })}
          </p>
        ) : (
          <Button variant="primary" size="lg" className="w-full" onClick={onChoose}>
            {t("driver.chooseSlot", { label: slot.label })}
          </Button>
        )}
      </div>
    </section>
  );
}

function GateCard({ gate }: { gate: Gate }) {
  const { t, i18n } = useTranslation();
  const decision =
    gate.lastDecision && gate.lastDecisionAt
      ? t("gate.lastDecision", {
          decision: t(`gate.decision.${gate.lastDecision}`),
          time: formatTime(gate.lastDecisionAt, i18n.language),
        })
      : gate.lastDecision
        ? t(`gate.decision.${gate.lastDecision}`)
        : t("gate.noDecision");
  return (
    <div className="flex items-center justify-between gap-3 rounded-ds-lg border border-line bg-surface p-4 shadow-e1">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-body-s">
        <p className="font-medium text-ink">{t("gate.label")}</p>
        <p className="text-ink-muted">{decision}</p>
      </div>
      <span
        data-gate={gate.position}
        className="shrink-0 rounded-full bg-subtle px-2.5 py-1.5 text-body-s font-medium whitespace-nowrap text-ink"
      >
        {t(`gate.position.${gate.position}`)}
      </span>
    </div>
  );
}

export function ParkingDetail({ id, position }: { id: string; position: Position | null }) {
  const { t } = useTranslation();
  const parking = useParking(id);
  useParkingRoom(id);
  const parkings = useParkings();
  const connection = useConnection();
  // A slot the driver tapped on the map, and the slot they confirmed. Both reset per parking (App keys by id).
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [chosenId, setChosenId] = useState<string | null>(null);

  const header = (
    <>
      <PageHeader back />
      {connection !== "live" && (
        <ConnectionBanner
          state={connection}
          updatedAt={parking.dataUpdatedAt || parkings.dataUpdatedAt}
        />
      )}
    </>
  );

  if (parking.isPending) {
    return (
      <>
        {header}
        <p className="sr-only">{t("common.loading")}</p>
        <div aria-busy="true" className="flex flex-col gap-3.5">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </>
    );
  }
  if (parking.isError) {
    const notFound = parking.error instanceof ApiError && parking.error.status === 404;
    return (
      <>
        {header}
        <ErrorState title={notFound ? t("driver.notFound") : undefined} />
      </>
    );
  }

  const { data } = parking;
  const full = data.status === "FULL";
  const picked = data.slots.find((slot) => slot.id === pickedId && slot.state === "FREE");
  const suggestedId = suggestSlot(data.slots);
  // The driver's own pick wins while it stays free; otherwise fall back to the suggestion rule.
  const target = picked ?? data.slots.find((slot) => slot.id === suggestedId) ?? null;
  const address = [
    t("driver.address", { address: data.address }),
    position && formatDistance(t, distanceKm(position, data)),
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <>
      {header}
      <section aria-label={data.name} className="flex flex-col gap-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <h1 className="text-h2 font-semibold text-ink">{data.name}</h1>
            <p className="text-body-s text-ink-muted">{address}</p>
          </div>
          <StatusPill status={data.status} />
        </div>
        <p className="flex items-baseline gap-2 whitespace-nowrap">
          <span
            className={`text-numeral-xl font-bold tabular-nums ${full ? "text-occupied-text" : "text-ink"}`}
          >
            {data.freeCount}/{data.totalCount}
          </span>
          <span className="text-body-l text-ink-muted">{t("driver.freeSlots")}</span>
        </p>

        {full && (
          <FullAlert
            name={data.name}
            alternative={pickAlternative(parkings.data ?? [], data.id, position)}
            position={position}
          />
        )}

        <SlotMap
          slots={data.slots}
          status={data.status}
          gate={data.gate}
          targetId={target?.id ?? null}
          onPick={(slotId) => {
            setPickedId(slotId);
            setChosenId(null);
          }}
        />

        {target && (
          <SuggestedSlot
            slot={target}
            picked={Boolean(picked) && target.id !== suggestedId}
            chosen={chosenId === target.id}
            onChoose={() => setChosenId(target.id)}
          />
        )}

        {data.gate && <GateCard gate={data.gate} />}
      </section>
    </>
  );
}
