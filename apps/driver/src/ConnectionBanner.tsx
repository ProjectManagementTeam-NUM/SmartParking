import { useParkings, useRealtimeStatus } from "@smart-parking/api-client/react";
import { useTranslation } from "react-i18next";
import { useSecondsSince } from "./hooks";

function LastUpdated({ at }: { at: number }) {
  const { t } = useTranslation();
  return <span>{t("connection.lastUpdated", { seconds: useSecondsSince(at) })}</span>;
}

/** Tells the driver the numbers may be stale while the realtime socket is down. */
export function ConnectionBanner() {
  const { t } = useTranslation();
  const status = useRealtimeStatus();
  const { dataUpdatedAt } = useParkings();

  if (status === "connected") return null;
  return (
    <p
      role="status"
      className="flex flex-wrap justify-center gap-x-2 bg-amber-100 px-4 py-2 text-sm text-amber-900"
    >
      <span className="font-semibold">{t("connection.reconnecting")}</span>
      {dataUpdatedAt > 0 && <LastUpdated at={dataUpdatedAt} />}
    </p>
  );
}
