import React from "react";
import type { Slot } from "@smart-parking/shared";

interface SlotMatrixProps {
  slots: Slot[];
  onToggleSlot: (slotId: string) => void;
}

export function SlotMatrix({ slots, onToggleSlot }: SlotMatrixProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-bold text-navy-900">Зогсоолын бодит матриц (2x3)</h3>
          <p className="text-xs text-slate-500">
            A1–A2: Бодит хэт авианы мэдрэгчтэй · A3–A6: Симуляци
          </p>
        </div>
        <span className="text-xs font-semibold text-slate-500">
          Слот дээр дарж төлөвийг өөрчлөх боломжтой
        </span>
      </div>

      {/* 2x3 Grid Container */}
      <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        {slots.map((slot) => {
          const isFree = slot.state === "FREE";
          const isOccupied = slot.state === "OCCUPIED";
          const isUnknown = slot.state === "UNKNOWN";
          const isLive = slot.source === "LIVE";

          return (
            <div
              key={slot.id}
              onClick={() => onToggleSlot(slot.id)}
              className={`group relative flex flex-col justify-between rounded-xl border p-4 transition-all cursor-pointer hover:shadow-md ${
                isFree
                  ? "border-green-200 bg-green-50/50 hover:border-green-400"
                  : isOccupied
                  ? "border-red-200 bg-red-50/40 hover:border-red-400"
                  : "border-slate-200 bg-slate-50 hover:border-slate-300"
              }`}
            >
              {/* Top row: Label & Source Tag */}
              <div className="flex items-center justify-between">
                <span className="text-xl font-extrabold text-navy-900">{slot.label}</span>
                <span
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    isLive
                      ? "bg-navy-900 text-white"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {isLive ? "● Бодит" : "Симуляци"}
                </span>
              </div>

              {/* Visual Slot Illustration (Car or Empty space) */}
              <div className="my-5 flex items-center justify-center">
                {isOccupied && (
                  <div className="relative flex flex-col items-center">
                    {/* Car Silhouette */}
                    <div className="flex h-16 w-11 flex-col items-center justify-center rounded-lg bg-red-600 text-white shadow-md">
                      <div className="h-2 w-7 rounded-sm bg-red-900/60 mb-1" />
                      <div className="h-5 w-8 rounded bg-red-800/80 flex items-center justify-center text-[10px] font-bold">
                        CAR
                      </div>
                      <div className="h-2 w-7 rounded-sm bg-red-900/60 mt-1" />
                    </div>
                    <span className="mt-2 text-[11px] font-bold text-red-600">Эзэлсэн</span>
                  </div>
                )}

                {isFree && (
                  <div className="flex flex-col items-center">
                    <div className="flex size-14 items-center justify-center rounded-xl border-2 border-dashed border-green-500 bg-green-100/60 text-green-700 font-extrabold text-2xl">
                      P
                    </div>
                    <span className="mt-2 text-[11px] font-bold text-green-700">Сул байр</span>
                  </div>
                )}

                {isUnknown && (
                  <div className="flex flex-col items-center">
                    <div className="flex size-14 items-center justify-center rounded-xl border-2 border-dashed border-slate-400 bg-slate-200/60 text-slate-500 font-extrabold text-2xl">
                      ?
                    </div>
                    <span className="mt-2 text-[11px] font-bold text-slate-500">Тодорхойгүй</span>
                  </div>
                )}
              </div>

              {/* Bottom footer: sensor hardware info or click hint */}
              <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-500">
                <span>{isLive ? "HC-SR04 хэт авиан" : "Систем тооцоолол"}</span>
                <span className="opacity-0 group-hover:opacity-100 text-blue-600 font-semibold transition-opacity">
                  Өөрчлөх ↺
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 text-xs text-slate-600">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-green-500" />
            <span>Сул (Чөлөөтэй)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-red-500" />
            <span>Эзэлсэн (Машинтай)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-slate-400" />
            <span>Тодорхойгүй (Offline)</span>
          </div>
        </div>
        <div className="text-[11px] text-slate-400">
          Слот тус бүр 2 сек тутам шинэчлэгдэнэ
        </div>
      </div>
    </div>
  );
}
