import React from "react";
import type { ParkingDetail } from "@smart-parking/shared";

interface GateControlWidgetProps {
  parking: ParkingDetail;
  gatePosition: "OPEN" | "CLOSED";
  gateMode: "AUTO" | "MANUAL";
  onToggleGate: (action: "OPEN" | "CLOSE") => void;
  onSetGateMode: (mode: "AUTO" | "MANUAL") => void;
}

export function GateControlWidget({
  parking,
  gatePosition,
  gateMode,
  onToggleGate,
  onSetGateMode,
}: GateControlWidgetProps) {
  const isOpen = gatePosition === "OPEN";
  const lastDecision = parking.gate?.lastDecision;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-bold text-navy-900">Хаалтын шуурхай удирдлага</h3>
          <p className="text-xs text-slate-500">ESP32 SG90 Серво мотор & Орох хаалт</p>
        </div>

        {/* Mode Toggle */}
        <div className="flex items-center gap-2 rounded-lg bg-slate-100 p-1">
          <button
            onClick={() => onSetGateMode("AUTO")}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
              gateMode === "AUTO"
                ? "bg-white text-navy-900 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Автомат
          </button>
          <button
            onClick={() => onSetGateMode("MANUAL")}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
              gateMode === "MANUAL"
                ? "bg-white text-navy-900 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Гараар
          </button>
        </div>
      </div>

      {/* Visual Barrier Simulation Box */}
      <div className="mt-5 relative flex h-44 w-full flex-col justify-end overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-b from-slate-900 to-navy-900 p-6 text-white shadow-inner">
        {/* Road and markings */}
        <div className="absolute inset-x-0 bottom-0 h-10 bg-slate-800/80 border-t border-slate-700/60 flex items-center justify-center">
          <div className="flex gap-4">
            <span className="h-1.5 w-6 rounded bg-amber-400 opacity-60" />
            <span className="h-1.5 w-6 rounded bg-amber-400 opacity-60" />
            <span className="h-1.5 w-6 rounded bg-amber-400 opacity-60" />
          </div>
        </div>

        {/* Barrier Housing & Arm */}
        <div className="relative z-10 flex items-end gap-3 mb-2">
          {/* Servo Post Housing */}
          <div className="flex flex-col items-center">
            <div className="h-16 w-8 rounded-t-md bg-amber-500 border border-amber-400 shadow-md flex items-center justify-center">
              <span className="size-2.5 rounded-full bg-slate-900" />
            </div>
            <div className="h-2 w-10 bg-slate-700 rounded-sm" />
          </div>

          {/* Barrier Arm with Animated Angle */}
          <div
            className="origin-bottom-left transition-transform duration-700 ease-out flex items-center w-36 sm:w-[220px]"
            style={{
              transform: isOpen ? "rotate(-75deg)" : "rotate(0deg)",
            }}
          >
            <div className="h-4 w-full rounded-r-md border border-slate-400/30 flex overflow-hidden shadow-lg bg-white">
              {/* Striped barrier arm */}
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className={`h-full flex-1 ${i % 2 === 0 ? "bg-red-600" : "bg-white"}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Live Gate Status Label in Viewport */}
        <div className="absolute top-4 right-4 flex flex-col items-end gap-1">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
              isOpen
                ? "bg-green-500/20 border border-green-400 text-green-300"
                : "bg-red-500/20 border border-red-400 text-red-300"
            }`}
          >
            <span
              className={`size-2 rounded-full ${isOpen ? "bg-green-400 animate-ping" : "bg-red-400"}`}
            />
            {isOpen ? "Нээлттэй (90°)" : "Хаалттай (0°)"}
          </span>
          <span className="text-[11px] text-slate-300">
            Горим: {gateMode === "AUTO" ? "Автомат мэдрэгчээр" : "Гараар удирдах"}
          </span>
        </div>
      </div>

      {/* Manual Action Buttons */}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button
          onClick={() => onToggleGate("OPEN")}
          disabled={isOpen}
          className={`flex items-center justify-center gap-2 rounded-xl py-3 px-4 font-bold text-sm transition-all ${
            isOpen
              ? "bg-slate-100 text-slate-400 cursor-not-allowed"
              : "bg-green-600 hover:bg-green-700 text-white shadow-md hover:shadow-lg active:scale-[0.98]"
          }`}
        >
          <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 10l7-7m0 0l7 7m-7-7v18" />
          </svg>
          Хаалт нээх
        </button>

        <button
          onClick={() => onToggleGate("CLOSE")}
          disabled={!isOpen}
          className={`flex items-center justify-center gap-2 rounded-xl py-3 px-4 font-bold text-sm transition-all ${
            !isOpen
              ? "bg-slate-100 text-slate-400 cursor-not-allowed"
              : "bg-red-600 hover:bg-red-700 text-white shadow-md hover:shadow-lg active:scale-[0.98]"
          }`}
        >
          <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
          Хаалт хаах
        </button>
      </div>

      {/* Decision Summary Info */}
      <div className="mt-4 rounded-lg bg-slate-50 border border-slate-100 p-3 text-xs text-slate-600">
        <div className="flex items-center justify-between font-semibold text-navy-900">
          <span>Сүүлийн шийдвэр:</span>
          <span className={lastDecision === "OPENED" ? "text-green-600" : "text-red-600"}>
            {lastDecision === "OPENED" ? "Зөвшөөрсөн (OPENED)" : "Татгалзсан (DENIED)"}
          </span>
        </div>
        <p className="mt-1 text-slate-500">
          {parking.freeCount > 0
            ? `Сул байр (${parking.freeCount}/${parking.totalCount}) байгаа тул автоматаар нэвтрүүлнэ.`
            : "Зогсоол дүүрсэн (0 сул байр) тул нэвтрэхийг хориглоно."}
        </p>
      </div>
    </div>
  );
}
