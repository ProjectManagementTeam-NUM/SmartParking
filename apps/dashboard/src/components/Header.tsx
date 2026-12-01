import React from "react";
import type { ParkingId } from "../demo/store";

interface HeaderProps {
  selectedParkingId: ParkingId;
  onSelectParking: (id: ParkingId) => void;
  socketConnected: boolean;
  lang: "mn" | "en";
  onToggleLang: () => void;
  onOpenMobileMenu: () => void;
}

export function Header({
  selectedParkingId,
  onSelectParking,
  socketConnected,
  lang,
  onToggleLang,
  onOpenMobileMenu,
}: HeaderProps) {
  return (
    <header className="shrink-0 border-b border-slate-200 bg-white px-4 py-3 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Hamburger + Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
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
            <div className="flex items-center gap-2">
              <h2 className="truncate text-sm sm:text-base font-bold text-navy-900">
                {selectedParkingId === "A"
                  ? "Зогсоол A — Сүхбаатарын талбай"
                  : "Зогсоол B — Энхтайваны өргөн чөлөө"}
              </h2>
              <span className="hidden sm:inline-flex shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                Төв удирдлага
              </span>
            </div>
            <p className="hidden sm:block text-xs text-slate-500">
              Бодит цагийн автоматжуулсан хяналтын систем
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Realtime Status Indicator */}
          <div className="flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-[11px] sm:text-xs font-medium text-green-700">
            <span className="relative flex size-2">
              {socketConnected && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex size-2 rounded-full ${
                  socketConnected ? "bg-green-600" : "bg-red-600"
                }`}
              />
            </span>
            <span className="hidden sm:inline">
              {socketConnected ? "Шууд холбогдсон" : "Сүлжээ тасарсан"}
            </span>
            <span className="sm:hidden">{socketConnected ? "Шууд" : "Тасарсан"}</span>
          </div>

          {/* Language switch */}
          <button
            onClick={onToggleLang}
            className="flex h-8 items-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            {lang === "mn" ? "🇲🇳 МН" : "🇬🇧 EN"}
          </button>

          {/* Operator Profile */}
          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="flex size-8 items-center justify-center rounded-full bg-blue-600 font-bold text-white text-xs shadow-sm">
              БЭ
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-bold text-navy-900 leading-none">Б. Энхжин</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Оператор</p>
            </div>
          </div>
        </div>
      </div>

      {/* Site Switcher Bar (Compact on Mobile, Inline feel on Desktop) */}
      <div className="mt-3 flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 w-full sm:w-fit">
        <button
          onClick={() => onSelectParking("A")}
          className={`flex-1 sm:flex-none rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
            selectedParkingId === "A"
              ? "bg-white text-navy-900 shadow-sm"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Зогсоол A (6 байр)
        </button>
        <button
          onClick={() => onSelectParking("B")}
          className={`flex-1 sm:flex-none rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
            selectedParkingId === "B"
              ? "bg-white text-navy-900 shadow-sm"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Зогсоол B (6 байр)
        </button>
      </div>
    </header>
  );
}
