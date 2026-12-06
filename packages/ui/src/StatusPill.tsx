import type { ParkingStatus } from "@smart-parking/shared";
import { useTranslation } from "react-i18next";

const styles: Record<ParkingStatus, { pill: string; dot: string }> = {
  AVAILABLE: { pill: "bg-free-bg text-free-text", dot: "bg-free" },
  FULL: { pill: "bg-occupied-bg text-occupied-text", dot: "bg-occupied" },
};

/** Colour is always paired with text. */
export function StatusPill({ status }: { status: ParkingStatus }) {
  const { t } = useTranslation();
  const style = styles[status];
  return (
    <span
      data-status={status}
      className={`inline-flex items-center gap-1.5 rounded-full py-1 pr-3 pl-2.5 text-xs leading-4 font-medium tracking-[0.1px] whitespace-nowrap ${style.pill}`}
    >
      <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${style.dot}`} />
      {t(`parking.status.${status}`)}
    </span>
  );
}
