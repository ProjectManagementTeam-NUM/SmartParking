import type { useTranslation } from "react-i18next";

type TFunction = ReturnType<typeof useTranslation>["t"];

/** "450 м" under a kilometre, "1.2 км" above. Straight-line, see distanceKm. */
export function formatDistance(t: TFunction, km: number): string {
  return km < 1
    ? t("driver.distanceM", { value: Math.round(km * 1000) })
    : t("driver.distanceKm", { value: km.toFixed(1) });
}

/** 24-hour "14:02" in the current UI language. */
export function formatTime(iso: string, language: string): string {
  return new Intl.DateTimeFormat(language, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}
