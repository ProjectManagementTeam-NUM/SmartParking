import type { RealtimeStatus } from "@smart-parking/api-client/react";
import type { ParkingSummary } from "@smart-parking/shared";
import { LanguageToggle } from "@smart-parking/ui";
import { useTranslation } from "react-i18next";

interface HeaderProps {
  parkings: ParkingSummary[];
  selectedParkingId: string;
  onSelectParking: (id: string) => void;
  realtimeStatus: RealtimeStatus;
  onOpenMobileMenu: () => void;
}

export function Header({
  parkings,
  selectedParkingId,
  onSelectParking,
  realtimeStatus,
  onOpenMobileMenu,
}: HeaderProps) {
  const { t } = useTranslation();
  const activeParking = parkings.find((p) => p.id === selectedParkingId);
  const connected = realtimeStatus === "connected";

  return (
    <header className="shrink-0 border-b border-slate-200 bg-white px-4 py-3 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Цэс нээх"
            className="flex lg:hidden size-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-navy-900 hover:bg-slate-100"
          >
            <svg className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-sm sm:text-base font-bold text-navy-900">
              {t("app.dashboardTitle")}
            </h1>
            {activeParking && (
              <p className="hidden sm:block truncate text-xs text-slate-500">
                {activeParking.name} · {activeParking.address}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div
            className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] sm:text-xs font-medium ${
              connected
                ? "border-free/30 bg-free-bg text-free-text"
                : "border-occupied/30 bg-occupied-bg text-occupied-text"
            }`}
          >
            <span className="relative flex size-2">
              {connected && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-free opacity-75" />
              )}
              <span
                className={`relative inline-flex size-2 rounded-full ${
                  connected ? "bg-free" : "bg-occupied"
                }`}
              />
            </span>
            <span>{connected ? t("connection.live") : t("connection.offline")}</span>
          </div>

          <LanguageToggle />
        </div>
      </div>

      {parkings.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 w-full sm:w-fit">
          {parkings.map((parking) => (
            <button
              type="button"
              key={parking.id}
              onClick={() => onSelectParking(parking.id)}
              className={`flex-1 sm:flex-none rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                selectedParkingId === parking.id
                  ? "bg-white text-navy-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {parking.name} ({t("parking.free", { free: parking.freeCount, total: parking.totalCount })})
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
