import React from "react";
import type { ParkingDetail } from "@smart-parking/shared";

interface StatCardsProps {
  parking: ParkingDetail;
  gatePosition: "OPEN" | "CLOSED";
  todayEntries?: number;
}

export function StatCards({ parking, gatePosition, todayEntries = 142 }: StatCardsProps) {
  const free = parking.freeCount;
  const total = parking.totalCount;
  const occupancyPercent = total > 0 ? Math.round(((total - free) / total) * 100) : 0;

  // Breakdown of live vs simulated
  const liveSlots = parking.slots.filter((s) => s.source === "LIVE");
  const freeLive = liveSlots.filter((s) => s.state === "FREE").length;
  const freeSim = parking.slots.filter((s) => s.source === "SIMULATED" && s.state === "FREE").length;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Card 1: Free / Total Slots */}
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
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-navy-900">{free}</span>
          <span className="text-base font-semibold text-slate-400">/ {total} сул</span>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>
            Бодит: <b className="text-navy-900">{freeLive}</b> · Симуляци:{" "}
            <b className="text-navy-900">{freeSim}</b>
          </span>
          <span className="inline-flex items-center text-green-600 font-semibold">
            {free > 0 ? "Сул байртай" : "Дүүрсэн"}
          </span>
        </div>
      </div>

      {/* Card 2: Occupancy Rate */}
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
            {occupancyPercent >= 90 ? "Маш их ачаалал" : occupancyPercent >= 60 ? "Дундаж" : "Хэвийн"}
          </span>
        </div>
        {/* Progress bar */}
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full transition-all duration-500 rounded-full ${
              occupancyPercent >= 90
                ? "bg-red-500"
                : occupancyPercent >= 60
                ? "bg-amber-500"
                : "bg-green-500"
            }`}
            style={{ width: `${occupancyPercent}%` }}
          />
        </div>
      </div>

      {/* Card 3: Today's Entries */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Өнөөдрийн нэвтрэлт
          </p>
          <div className="flex size-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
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
          <span className="text-3xl font-extrabold text-navy-900">{todayEntries}</span>
          <span className="text-base font-semibold text-slate-400">машин</span>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-xs text-emerald-600 font-semibold">
          <span>↑ 12%</span>
          <span className="text-slate-400 font-normal">өчигдрийн дунджаас</span>
        </div>
      </div>

      {/* Card 4: Gate Status */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Орох хаалтын төлөв
          </p>
          <div
            className={`flex size-9 items-center justify-center rounded-lg ${
              gatePosition === "OPEN"
                ? "bg-green-100 text-green-700"
                : "bg-slate-100 text-slate-600"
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
            className={`text-2xl font-extrabold tracking-tight ${
              gatePosition === "OPEN" ? "text-green-600" : "text-navy-900"
            }`}
          >
            {gatePosition === "OPEN" ? "НЭЭЛТТЭЙ" : "ХААЛТТАЙ"}
          </span>
          <span
            className={`size-2.5 rounded-full ${
              gatePosition === "OPEN" ? "bg-green-500 animate-pulse" : "bg-slate-400"
            }`}
          />
        </div>
        <p className="mt-3 text-xs text-slate-500 truncate">
          {parking.gate?.lastDecision === "OPENED"
            ? "Сүүлд: Машин нэвтрүүлсэн"
            : "Сүүлд: Нэвтрэхээс татгалзсан"}
        </p>
      </div>
    </div>
  );
}
