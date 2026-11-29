import type { SlotSource } from "@smart-parking/shared";
import { useTranslation } from "react-i18next";

/** Live = real HC-SR04 sensor. Simulated = simulator-driven. */
export function SourceTag({ source }: { source: SlotSource }) {
  const { t } = useTranslation();
  const live = source === "LIVE";
  return (
    <span
      data-source={source}
      className={`inline-flex shrink-0 items-center gap-1 rounded-ds-sm px-1.5 py-0.5 text-label-xs font-medium whitespace-nowrap ${live ? "bg-navy-900 text-white" : "bg-subtle text-ink-muted"}`}
    >
      {live && <span aria-hidden="true" className="size-1.5 rounded-full bg-blue-600" />}
      {t(`slot.source.${source}`)}
    </span>
  );
}
