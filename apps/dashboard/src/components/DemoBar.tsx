import React, { useState } from "react";
import type { ParkingId } from "../demo/store";

interface DemoBarProps {
  selectedParkingId: ParkingId;
  onCarArrives: (id: ParkingId) => void;
  onCarLeaves: (id: ParkingId) => void;
  onFill: (id: ParkingId) => void;
  onToggleOffline: () => void;
  onReset: () => void;
  sensorsOffline: boolean;
}

export function DemoBar({
  selectedParkingId,
  onCarArrives,
  onCarLeaves,
  onFill,
  onToggleOffline,
  onReset,
  sensorsOffline,
}: DemoBarProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-30 flex flex-col items-end gap-3">
      {isOpen && (
        <div className="w-[calc(100vw-2rem)] sm:w-80 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xl transition-all">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h4 className="text-sm font-bold text-navy-900">Туршилтын удирдлага (Demo)</h4>
              <p className="text-[11px] text-slate-500">Симуляци болон шалгалтын товчлуурууд</p>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              ✕
            </button>
          </div>

          <div className="mt-4 space-y-2">
            <button
              onClick={() => onCarArrives(selectedParkingId)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-navy-900 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 transition-all"
            >
              <span>🚗 Хаалганд машин ирлээ</span>
              <span className="text-[10px] text-slate-400 font-normal">Хаалт нээгдэнэ</span>
            </button>

            <button
              onClick={() => onCarLeaves(selectedParkingId)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-navy-900 hover:bg-green-50 hover:text-green-700 hover:border-green-200 transition-all"
            >
              <span>📤 Машин гарлаа</span>
              <span className="text-[10px] text-slate-400 font-normal">Байр суларна</span>
            </button>

            <button
              onClick={() => onFill(selectedParkingId)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-navy-900 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-all"
            >
              <span>🚫 Зогсоолыг бүрэн дүүргэх</span>
              <span className="text-[10px] text-slate-400 font-normal">0/6 сул байр</span>
            </button>

            <button
              onClick={onToggleOffline}
              className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-all ${
                sensorsOffline
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span>📡 ESP32 Offline горим</span>
              <span className="text-[10px] font-normal">
                {sensorsOffline ? "Мэдрэгч offline" : "Хэвийн онлайн"}
              </span>
            </button>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[10px] text-slate-400">Зогсоол: {selectedParkingId}</span>
            <button
              onClick={onReset}
              className="text-xs font-semibold text-slate-500 hover:text-navy-900 transition-colors"
            >
              ↺ Эхний төлөв рүү
            </button>
          </div>
        </div>
      )}

      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-full bg-navy-900 px-3.5 sm:px-4 py-2.5 text-xs font-bold text-white shadow-xl hover:bg-navy-800 active:scale-95 transition-all"
      >
        <span className="flex size-2 rounded-full bg-amber-400 animate-pulse" />
        <span className="sm:hidden">{isOpen ? "Хаах" : "Демо"}</span>
        <span className="hidden sm:inline">{isOpen ? "Хаах" : "Туршилтын удирдлага (Demo)"}</span>
      </button>
    </div>
  );
}
