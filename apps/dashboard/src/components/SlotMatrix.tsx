import {
  ACCESSIBLE_LABELS,
  SENSOR_NO,
  SITE_LAYOUT,
  suggestSlot,
  type ParkingDetail,
  type SiteId,
  type Slot,
} from "@smart-parking/shared";
import { useTranslation } from "react-i18next";

interface SlotMatrixProps {
  parking: ParkingDetail;
  onOverrideSlot: (slot: Slot) => void;
  overridingSlotId?: string | null;
}

export function SlotMatrix({ parking, onOverrideSlot, overridingSlotId }: SlotMatrixProps) {
  const { t } = useTranslation();
  const byLabel = new Map(parking.slots.map((s) => [s.label, s]));
  const layout =
    SITE_LAYOUT[parking.id as SiteId] ??
    // Fallback if an unknown parking id appears
    Array.from({ length: Math.ceil(parking.slots.length / 2) }, (_, idx) => [
      parking.slots[idx * 2]?.label ?? "",
      parking.slots[idx * 2 + 1]?.label ?? "",
    ]);

  const suggestedId = suggestSlot(parking.slots);

  const handleSlotClick = (slot: Slot) => {
    if (slot.source === "LIVE") {
      const sensor = SENSOR_NO[slot.label] ?? t("slot.source.LIVE");
      const confirmed = window.confirm(
        t("dashboard.overrideConfirm", { label: slot.label, sensor }),
      );
      if (!confirmed) return;
    }
    onOverrideSlot(slot);
  };

  const renderSlotCard = (label: string) => {
    const slot = byLabel.get(label);
    if (!slot) {
      return <div key={label} className="rounded-xl border border-dashed border-slate-200 p-3" />;
    }

    const isFree = slot.state === "FREE";
    const isOccupied = slot.state === "OCCUPIED";
    const isUnknown = slot.state === "UNKNOWN";
    const isLive = slot.source === "LIVE";
    const isAccessible = ACCESSIBLE_LABELS.includes(slot.label);
    const sensorNo = SENSOR_NO[slot.label];
    const isSuggested = slot.id === suggestedId;
    const isUpdating = overridingSlotId === slot.id;

    return (
      <button
        type="button"
        key={slot.id}
        onClick={() => handleSlotClick(slot)}
        disabled={isUpdating}
        aria-label={`${slot.label} ${t(`slot.state.${slot.state}`)}`}
        className={`group relative flex flex-col justify-between rounded-xl border p-2.5 sm:p-3.5 text-left transition-all cursor-pointer hover:shadow-md disabled:opacity-60 ${
          isSuggested
            ? "border-blue-600 bg-blue-50/70 ring-1 ring-blue-600/30"
            : isFree
              ? "border-free/40 bg-free-bg/60 hover:border-free"
              : isOccupied
                ? "border-occupied/40 bg-occupied-bg/60 hover:border-occupied"
                : "border-unknown/40 bg-unknown-bg hover:border-unknown"
        }`}
      >
        <div className="flex items-start justify-between gap-1">
          <div className="flex items-center gap-1">
            <span className="text-sm sm:text-base font-extrabold text-navy-900">
              {slot.label}
            </span>
            {isAccessible && (
              <span
                title={t("slot.accessible")}
                aria-label={t("slot.accessible")}
                className="inline-flex size-5 items-center justify-center rounded bg-blue-50 text-[11px] font-bold text-blue-700"
              >
                ♿
              </span>
            )}
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
              isLive ? "bg-navy-900 text-white" : "bg-slate-200 text-slate-700"
            }`}
          >
            {sensorNo ? `${sensorNo} · ` : ""}
            {t(`slot.source.${slot.source}`)}
          </span>
        </div>

        <div className="my-2.5 sm:my-3.5 flex items-center justify-center">
          {isOccupied && (
            <div className="flex h-10 w-8 sm:h-12 sm:w-9 flex-col items-center justify-center rounded-md bg-occupied text-white shadow-sm">
              <div className="h-1.5 w-5 rounded-xs bg-black/25 mb-1" />
              <div className="h-3.5 w-6 rounded-xs bg-black/20" />
              <div className="h-1.5 w-5 rounded-xs bg-black/25 mt-1" />
            </div>
          )}

          {isFree && (
            <div
              className={`flex size-10 sm:size-11 items-center justify-center rounded-lg border-2 border-dashed font-extrabold text-lg sm:text-xl ${
                isSuggested
                  ? "border-blue-600 bg-blue-50 text-blue-700"
                  : "border-free bg-free-bg text-free-text"
              }`}
            >
              P
            </div>
          )}

          {isUnknown && (
            <div className="flex size-10 sm:size-11 items-center justify-center rounded-lg border-2 border-dashed border-unknown bg-unknown-bg text-unknown-text font-extrabold text-lg sm:text-xl">
              ?
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-slate-200/60 text-[10px] sm:text-[11px]">
          <span
            className={`font-bold ${
              isSuggested
                ? "text-blue-700"
                : isFree
                  ? "text-free-text"
                  : isOccupied
                    ? "text-occupied-text"
                    : "text-unknown-text"
            }`}
          >
            {isSuggested ? t("slot.suggested") : t(`slot.state.${slot.state}`)}
          </span>
          <span className="hidden sm:inline opacity-0 group-hover:opacity-100 text-blue-600 font-semibold transition-opacity">
            ↺
          </span>
        </div>
      </button>
    );
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-bold text-navy-900">{t("driver.slotMap")}</h3>
          <p className="text-xs text-slate-500">
            {parking.name} · {t("parking.free", { free: parking.freeCount, total: parking.totalCount })}
          </p>
        </div>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            parking.status === "AVAILABLE"
              ? "bg-free-bg text-free-text"
              : "bg-occupied-bg text-occupied-text"
          }`}
        >
          {t(`parking.status.${parking.status}`)}
        </span>
      </div>

      {/* Physical model layout: gate at start of lane -> rows inward */}
      <div className="mt-4 rounded-xl border border-slate-200 bg-canvas p-3 sm:p-4">
        {/* Entry Gate at the start of the lane */}
        <div className="mb-3 flex flex-col items-center gap-1">
          <div
            className={`h-2 w-28 sm:w-36 rounded-full ${
              parking.status === "AVAILABLE" ? "bg-free" : "bg-barrier"
            }`}
          />
          <span className="text-[11px] font-semibold text-ink-muted">
            {t("gate.label")} ·{" "}
            {parking.status === "AVAILABLE" ? t("gate.willAdmit") : t("gate.willDeny")}
          </span>
        </div>

        {/* 2 columns + central entry lane */}
        <div className="space-y-2.5 sm:space-y-3">
          {layout.map(([leftLabel, rightLabel], rowIdx) => (
            <div key={rowIdx} className="grid grid-cols-[1fr_28px_1fr] sm:grid-cols-[1fr_44px_1fr] items-stretch gap-2 sm:gap-3">
              {renderSlotCard(leftLabel)}

              {/* Central lane */}
              <div className="flex flex-col items-center justify-center">
                <div className="h-full w-0.5 border-l-2 border-dashed border-line-strong" />
                <span className="my-1 text-[10px] font-bold text-slate-400">↓</span>
                <div className="h-full w-0.5 border-l-2 border-dashed border-line-strong" />
              </div>

              {renderSlotCard(rightLabel)}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-free" />
            <span>{t("slot.state.FREE")}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-occupied" />
            <span>{t("slot.state.OCCUPIED")}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-unknown" />
            <span>{t("slot.state.UNKNOWN")}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-blue-700 font-bold">♿</span>
            <span>{t("slot.accessible")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
