import type { Device } from "@smart-parking/shared";
import { useTranslation } from "react-i18next";

interface Esp32TelemetryProps {
  devices: Device[];
  isLoading?: boolean;
}

function formatLastSeen(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export function Esp32Telemetry({ devices, isLoading }: Esp32TelemetryProps) {
  const { t } = useTranslation();
  const onlineCount = devices.filter((d) => d.online).length;
  const allOnline = devices.length > 0 && onlineCount === devices.length;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-bold text-navy-900">ESP32 Төхөөрөмжүүд</h3>
          <p className="text-xs text-slate-500">Төхөөрөмжийн холболт ба firmware төлөв</p>
        </div>
        <span
          className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
            allOnline ? "bg-free-bg text-free-text" : "bg-occupied-bg text-occupied-text"
          }`}
        >
          <span
            className={`size-1.5 rounded-full ${
              allOnline ? "bg-free animate-pulse" : "bg-occupied"
            }`}
          />
          {allOnline ? t("dashboard.online") : t("dashboard.offline")}
        </span>
      </div>

      {isLoading ? (
        <p className="py-6 text-center text-xs text-slate-400">{t("common.loading")}</p>
      ) : devices.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-400">Төхөөрөмж бүртгэгдээгүй байна</p>
      ) : (
        <div className="mt-4 space-y-2.5">
          {devices.map((device) => (
            <div
              key={device.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-navy-900">{device.id}</span>
                  {device.parkingId && (
                    <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                      Site {device.parkingId}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Firmware: {device.firmwareVersion ?? "—"} · Сүүлийн дохио:{" "}
                  {formatLastSeen(device.lastSeenAt)}
                </p>
              </div>
              <span
                className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  device.online
                    ? "bg-free-bg text-free-text"
                    : "bg-occupied-bg text-occupied-text"
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${
                    device.online ? "bg-free" : "bg-occupied"
                  }`}
                />
                {device.online ? t("dashboard.online") : t("dashboard.offline")}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
