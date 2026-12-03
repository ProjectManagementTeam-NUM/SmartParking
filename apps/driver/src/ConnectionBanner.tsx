import { useTranslation } from "react-i18next";
import { Button } from "./components/Button";
import { ConnectionIndicator } from "./components/ConnectionIndicator";
import { useRefresh, useSecondsSince, type ConnectionState } from "./hooks";

function Stale({ at }: { at: number }) {
  const { t } = useTranslation();
  return (
    <p className="text-body-s text-ink">
      {t("connection.stale", { seconds: useSecondsSince(at) })}
    </p>
  );
}

/** Tells the driver the numbers may be stale while the realtime socket is down (ФШ/05). */
export function ConnectionBanner({
  state,
  updatedAt,
}: {
  state: Exclude<ConnectionState, "live">;
  /** When the shown data was last fetched (0 = never). */
  updatedAt: number;
}) {
  const { t } = useTranslation();
  const refresh = useRefresh();

  return (
    <div
      role="status"
      className="flex flex-col items-start gap-2.5 rounded-ds-lg border border-warning bg-warning-bg p-4"
    >
      <ConnectionIndicator state={state} />
      {updatedAt > 0 && <Stale at={updatedAt} />}
      <Button variant="secondary" size="md" className="w-full" onClick={refresh}>
        {t("connection.retryNow")}
      </Button>
    </div>
  );
}

/** "Live · 2 сек өмнө": shown above the list while the socket is up. */
export function LiveStatus({
  updatedAt,
  className = "",
}: {
  updatedAt: number;
  className?: string;
}) {
  const { t } = useTranslation();
  const seconds = useSecondsSince(updatedAt);
  return (
    <div className={`flex items-center justify-between gap-3 ${className}`}>
      <ConnectionIndicator state="live" />
      {updatedAt > 0 && (
        <p className="text-body-s whitespace-nowrap text-ink-muted">
          {t("connection.secondsAgo", { seconds })}
        </p>
      )}
    </div>
  );
}
