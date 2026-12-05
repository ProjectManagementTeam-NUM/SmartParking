import type { SlotSource } from "@smart-parking/shared";
import { useTranslation } from "react-i18next";

/** Live = real HC-SR04 sensor (with its number on the model, S1–S3). Simulated = simulator-driven. */
export function SourceTag({ source, sensorNo }: { source: SlotSource; sensorNo?: string }) {
  const { t } = useTranslation();
  const live = source === "LIVE";
  return (
    <span
      data-source={source}
      className={`inline-flex shrink-0 items-center gap-1 rounded-ds-sm px-1.5 py-0.5 text-label-xs font-medium whitespace-nowrap ${live ? "bg-navy-900 text-white" : "bg-subtle text-ink-muted"}`}
    >
      {live && <span aria-hidden="true" className="size-1.5 rounded-full bg-blue-600" />}
      {t(`slot.source.${source}`)}
      {live && sensorNo && <span className="font-semibold">{sensorNo}</span>}
    </span>
  );
}
