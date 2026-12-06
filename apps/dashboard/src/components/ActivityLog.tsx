import type { EventRecord } from "@smart-parking/shared";
import { useTranslation } from "react-i18next";

interface ActivityLogProps {
  events: EventRecord[];
  isLoading?: boolean;
}

function formatEventTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export function ActivityLog({ events, isLoading }: ActivityLogProps) {
  const { t } = useTranslation();

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-bold text-navy-900">Үйл явдлын лог</h3>
          <p className="text-xs text-slate-500">Системийн сүүлийн бүртгэлүүд</p>
        </div>
        <span className="flex shrink-0 whitespace-nowrap items-center gap-1.5 text-xs text-free-text font-semibold">
          <span className="size-2 rounded-full bg-free animate-pulse" />
          <span className="hidden sm:inline">{t("connection.live")}</span>
          <span className="sm:hidden">Шууд</span>
        </span>
      </div>

      <div className="mt-4 space-y-2.5 max-h-96 overflow-y-auto pr-1">
        {isLoading ? (
          <p className="text-center text-xs text-slate-400 py-8">{t("common.loading")}</p>
        ) : events.length === 0 ? (
          <p className="text-center text-xs text-slate-400 py-8">Үйл явдал бүртгэгдээгүй байна</p>
        ) : (
          events.map((evt) => {
            const isPositive = evt.type === "gate.opened" || evt.type === "device.online";
            const isAlert = evt.type === "gate.denied" || evt.type === "device.offline";
            const isOverride = evt.type === "slot.overridden";

            const details = [
              evt.parkingId ? `Зогсоол ${evt.parkingId}` : null,
              evt.slotId ? `Байр ${evt.slotId}` : null,
              evt.deviceId ? evt.deviceId : null,
            ]
              .filter(Boolean)
              .join(" · ");

            return (
              <div
                key={evt.id}
                className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs"
              >
                <div
                  className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    isPositive
                      ? "bg-free-bg text-free-text"
                      : isAlert
                        ? "bg-occupied-bg text-occupied-text"
                        : isOverride
                          ? "bg-warning-bg text-warning-text"
                          : "bg-blue-50 text-blue-700"
                  }`}
                >
                  {isPositive ? "✓" : isAlert ? "!" : isOverride ? "✎" : "ℹ"}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-navy-900 truncate">
                      {t(`dashboard.eventTypes.${evt.type}`)}
                    </p>
                    <span className="shrink-0 text-[10px] text-slate-400 font-medium">
                      {formatEventTime(evt.createdAt)}
                    </span>
                  </div>
                  {details && <p className="mt-0.5 text-slate-600 truncate">{details}</p>}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
