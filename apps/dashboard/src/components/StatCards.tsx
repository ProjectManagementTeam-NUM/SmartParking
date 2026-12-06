import type { EventRecord, ParkingDetail } from "@smart-parking/shared";
import { useTranslation } from "react-i18next";

interface StatCardsProps {
  parking: ParkingDetail;
  events: EventRecord[];
}

function formatGateTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
}

export function StatCards({ parking, events }: StatCardsProps) {
  const { t } = useTranslation();
  const free = parking.freeCount;
  const total = parking.totalCount;
  const occupancyPercent = total > 0 ? Math.round(((total - free) / total) * 100) : 0;

  const liveSlots = parking.slots.filter((s) => s.source === "LIVE");
  const freeLive = liveSlots.filter((s) => s.state === "FREE").length;
  const freeSim = parking.slots.filter((s) => s.source === "SIMULATED" && s.state === "FREE").length;

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const todayGateOpenedCount = events.filter(
    (e) =>
      e.type === "gate.opened" &&
      e.parkingId === parking.id &&
      e.createdAt.startsWith(todayPrefix),
  ).length;

  const lastDecision = parking.gate?.lastDecision;
  const lastDecisionTime = formatGateTime(parking.gate?.lastDecisionAt);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Сул байр / Багтаамж
          </p>
          <div className="flex size-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <svg className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-navy-900">{free}</span>
          <span className="text-base font-semibold text-slate-400">
            / {total} {t("slot.state.FREE").toLowerCase()}
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>
            {t("slot.source.LIVE")}: <b className="text-navy-900">{freeLive}</b> ·{" "}
            {t("slot.source.SIMULATED")}: <b className="text-navy-900">{freeSim}</b>
          </span>
          <span
            className={`inline-flex items-center font-semibold ${
              parking.status === "AVAILABLE" ? "text-free-text" : "text-occupied-text"
            }`}
          >
            {t(`parking.status.${parking.status}`)}
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Ачааллын түвшин
          </p>
          <div className="flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <svg className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-navy-900">{occupancyPercent}%</span>
          <span className="text-xs font-semibold text-slate-400">
            {t(`parking.status.${parking.status}`)}
          </span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full transition-all duration-500 rounded-full ${
              occupancyPercent >= 90
                ? "bg-occupied"
                : occupancyPercent >= 60
                  ? "bg-warning"
                  : "bg-free"
            }`}
            style={{ width: `${occupancyPercent}%` }}
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Өнөөдрийн нэвтрэлт
          </p>
          <div className="flex size-9 items-center justify-center rounded-lg bg-free-bg text-free-text">
            <svg className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
              />
            </svg>
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-navy-900">{todayGateOpenedCount}</span>
          <span className="text-base font-semibold text-slate-400">нэвтрэлт</span>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          {t("dashboard.eventTypes.gate.opened")}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t("gate.label")}
          </p>
          <div
            className={`flex size-9 items-center justify-center rounded-lg ${
              lastDecision === "OPENED"
                ? "bg-free-bg text-free-text"
                : lastDecision === "DENIED"
                  ? "bg-occupied-bg text-occupied-text"
                  : "bg-unknown-bg text-unknown-text"
            }`}
          >
            <svg className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
              />
            </svg>
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span
            className={`text-xl font-extrabold tracking-tight ${
              lastDecision === "OPENED"
                ? "text-free-text"
                : lastDecision === "DENIED"
                  ? "text-occupied-text"
                  : "text-navy-900"
            }`}
          >
            {lastDecision ? t(`gate.decision.${lastDecision}`) : t("gate.noDecision")}
          </span>
        </div>
        <p className="mt-3 text-xs text-slate-500 truncate">
          {lastDecision
            ? lastDecisionTime
              ? t("gate.lastDecision", {
                  decision: t(`gate.decision.${lastDecision}`),
                  time: lastDecisionTime,
                })
              : t("gate.lastDecisionNoTime", {
                  decision: t(`gate.decision.${lastDecision}`),
                })
            : t("gate.noDecision")}
        </p>
      </div>
    </div>
  );
}
