import React from "react";
import type { ParkingId } from "../demo/store";

interface HeaderProps {
  selectedParkingId: ParkingId;
  onSelectParking: (id: ParkingId) => void;
  socketConnected: boolean;
  lang: "mn" | "en";
  onToggleLang: () => void;
}

export function Header({
  selectedParkingId,
  onSelectParking,
  socketConnected,
  lang,
  onToggleLang,
}: HeaderProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-8">
      {/* Location / Site Selector */}
      <div className="flex items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-navy-900">
              {selectedParkingId === "A"
                ? "Зогсоол A — Сүхбаатарын талбай"
                : "Зогсоол B — Энхтайваны өргөн чөлөө"}
            </h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
              Төв удирдлага
            </span>
          </div>
          <p className="text-xs text-slate-500">Бодит цагийн автоматжуулсан хяналтын систем</p>
        </div>

        {/* Quick site switcher */}
        <div className="ml-4 flex rounded-lg border border-slate-200 bg-slate-50 p-1">
          <button
            onClick={() => onSelectParking("A")}
            className={`rounded-md px-3 py-1 text-xs font-semibold transition-all ${
              selectedParkingId === "A"
                ? "bg-white text-navy-900 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Зогсоол A (6 байр)
          </button>
          <button
            onClick={() => onSelectParking("B")}
            className={`rounded-md px-3 py-1 text-xs font-semibold transition-all ${
              selectedParkingId === "B"
                ? "bg-white text-navy-900 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Зогсоол B (6 байр)
          </button>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-4">
        {/* Realtime Status Indicator */}
        <div className="flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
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
          {socketConnected ? "Шууд холбогдсон" : "Сүлжээ тасарсан"}
        </div>

        {/* Language switch */}
        <button
          onClick={onToggleLang}
          className="flex h-8 items-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          {lang === "mn" ? "🇲🇳 МН" : "🇬🇧 EN"}
        </button>

        {/* Operator Profile */}
        <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
          <div className="flex size-8 items-center justify-center rounded-full bg-blue-600 font-bold text-white text-xs shadow-sm">
            БЭ
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-xs font-bold text-navy-900 leading-none">Б. Энхжин</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Оператор</p>
          </div>
        </div>
      </div>
    </header>
  );
}
