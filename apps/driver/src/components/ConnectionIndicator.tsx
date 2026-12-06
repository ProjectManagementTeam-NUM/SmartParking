import { useTranslation } from "react-i18next";
import type { ConnectionState } from "../hooks";

const styles: Record<ConnectionState, { pill: string; dot: string }> = {
  live: { pill: "bg-free-bg text-free-text", dot: "bg-free ring-[3px] ring-free/25" },
  reconnecting: {
    pill: "bg-warning-bg text-warning-text",
    dot: "bg-warning ring-[3px] ring-warning/25 animate-pulse",
  },
  offline: {
    pill: "bg-unknown-bg text-unknown-text",
    dot: "bg-unknown ring-[3px] ring-unknown/25",
  },
};

/** Socket state. Live = connected; Reconnecting = socket dropped, data may be stale; Offline = no network. */
export function ConnectionIndicator({ state }: { state: ConnectionState }) {
  const { t } = useTranslation();
  const style = styles[state];
  return (
    <span
      data-connection={state}
      className={`inline-flex items-center gap-2 rounded-full py-1.5 pr-3 pl-2.5 text-label-s font-medium whitespace-nowrap ${style.pill}`}
    >
      <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${style.dot}`} />
      {t(`connection.${state}`)}
    </span>
  );
}
