import React from "react";
import type { DemoState } from "../demo/store";

interface Esp32TelemetryProps {
  esp32: DemoState["esp32"];
  onToggleOffline: () => void;
}

export function Esp32Telemetry({ esp32, onToggleOffline }: Esp32TelemetryProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-bold text-navy-900">ESP32 & IoT Телеметр</h3>
          <p className="text-xs text-slate-500">Zone A төхөөрөмж ба физик мэдрэгчийн төлөв</p>
        </div>
        <span
          className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
            esp32.online
              ? "bg-green-100 text-green-700"
              : "bg-red-100 text-red-700"
          }`}
        >
          <span
            className={`size-1.5 rounded-full ${
              esp32.online ? "bg-green-600 animate-pulse" : "bg-red-600"
            }`}
          />
          {esp32.online ? "Онлайн" : "Offline"}
        </span>
      </div>

      {/* Network & Device Info Grid */}
      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
          <span className="text-slate-400 text-[10px] uppercase font-semibold">IP Хаяг</span>
          <p className="font-bold text-navy-900 mt-0.5">{esp32.ip}</p>
        </div>
        <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
          <span className="text-slate-400 text-[10px] uppercase font-semibold">Wi-Fi RSSI</span>
          <p className="font-bold text-navy-900 mt-0.5">
            {esp32.online ? `${esp32.rssi} dBm (Маш сайн)` : "Тасарсан"}
          </p>
        </div>
        <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
          <span className="text-slate-400 text-[10px] uppercase font-semibold">Ажилласан хугацаа</span>
          <p className="font-bold text-navy-900 mt-0.5">{esp32.uptime}</p>
        </div>
        <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
          <span className="text-slate-400 text-[10px] uppercase font-semibold">Сүүлийн дохио</span>
          <p className="font-bold text-navy-900 mt-0.5">{esp32.lastHeartbeat}</p>
        </div>
      </div>

      {/* Sensor Pinouts */}
      <div className="mt-4">
        <p className="text-xs font-bold text-navy-900 mb-2">Холбогдсон төхөөрөмжүүд:</p>
        <div className="space-y-2 text-xs">
          {esp32.sensors.map((sensor, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/60 p-2.5"
            >
              <div>
                <span className="font-bold text-navy-900">{sensor.label}</span>
                <span className="ml-2 text-[10px] text-slate-400">{sensor.pin}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-700">{sensor.distanceCm} см</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    sensor.state === "Сул"
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {sensor.state}
                </span>
              </div>
            </div>
          ))}

          {/* Servo Motor info */}
          <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/60 p-2.5">
            <div>
              <span className="font-bold text-navy-900">SG90 Серво мотор</span>
              <span className="ml-2 text-[10px] text-slate-400">PWM Pin: {esp32.servo.pin}</span>
            </div>
            <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
              Өнцөг: {esp32.servo.angle}°
            </span>
          </div>
        </div>
      </div>

      {/* Sensor Offline toggle test */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
        <button
          onClick={onToggleOffline}
          className="text-xs font-semibold text-slate-500 hover:text-red-600 transition-colors"
        >
          {esp32.online ? "⚠️ Холболт таслах тест хийх" : "↺ Төхөөрөмжийг сэргээх"}
        </button>
      </div>
    </div>
  );
}
