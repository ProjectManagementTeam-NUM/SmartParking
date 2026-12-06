import type { Device } from "@smart-parking/shared";
import { useTranslation } from "react-i18next";

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  devices: Device[];
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({
  currentTab,
  onSelectTab,
  devices,
  mobileOpen = false,
  onCloseMobile,
}: SidebarProps) {
  const { t } = useTranslation();
  const onlineCount = devices.filter((d) => d.online).length;
  const allOnline = devices.length > 0 && onlineCount === devices.length;
  const firmwareVersion = devices.find((d) => d.firmwareVersion)?.firmwareVersion;

  const menuItems = [
    {
      id: "overview",
      label: "Хяналтын самбар",
      icon: (
        <svg className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
          />
        </svg>
      ),
    },
    {
      id: "slots",
      label: "Зогсоолын байрууд",
      icon: (
        <svg className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2"
          />
        </svg>
      ),
    },
    {
      id: "logs",
      label: "Үйл явдлын түүх",
      icon: (
        <svg className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
    },
    {
      id: "devices",
      label: "ESP32 & Сенсорууд",
      icon: (
        <svg className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"
          />
        </svg>
      ),
    },
  ];

  const handleSelect = (id: string) => {
    onSelectTab(id);
    onCloseMobile?.();
  };

  const sidebarContent = (
    <div className="flex h-full w-64 flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-slate-100 px-6">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-navy-900 text-white font-bold text-lg shadow-sm">
            P
          </div>
          <div>
            <p className="text-base font-bold text-navy-900 leading-tight">Smart Parking</p>
            <p className="text-xs font-medium text-slate-400">{t("app.dashboardTitle")}</p>
          </div>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Цэс хаах"
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            ✕
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 p-4 overflow-y-auto">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Үндсэн цэс
        </p>
        {menuItems.map((item) => {
          const active = currentTab === item.id;
          return (
            <button
              type="button"
              key={item.id}
              onClick={() => handleSelect(item.id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all ${
                active
                  ? "bg-blue-50 text-blue-700 font-semibold"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span className={active ? "text-blue-600" : "text-slate-400"}>{item.icon}</span>
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-100 p-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">ESP32</span>
            <span
              className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                allOnline
                  ? "bg-free-bg text-free-text"
                  : "bg-occupied-bg text-occupied-text"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  allOnline ? "bg-free animate-pulse" : "bg-occupied"
                }`}
              />
              {allOnline
                ? `${onlineCount}/${devices.length} ${t("dashboard.online")}`
                : `${onlineCount}/${devices.length} ${t("dashboard.offline")}`}
            </span>
          </div>
          {firmwareVersion && (
            <p className="mt-1 text-[11px] text-slate-500">Firmware: {firmwareVersion}</p>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex w-64 shrink-0 border-r border-slate-200 bg-white">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy-900/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 flex h-full shadow-2xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
