import { useTranslation } from "react-i18next";
import wifiOffUrl from "./assets/wifi-off.svg";
import { Button } from "./components/Button";
import { useRefresh } from "./hooks";

/** Nothing to show: the first load failed. */
export function ErrorState({ title }: { title?: string }) {
  const { t } = useTranslation();
  const refresh = useRefresh();
  return (
    <div role="alert" className="flex flex-col items-center gap-3 pt-[120px] text-center">
      <img src={wifiOffUrl} alt="" width={56} height={56} />
      <p className="text-h3 font-semibold text-ink">{title ?? t("common.error")}</p>
      <p className="text-body-m text-ink-muted">{t("driver.errorBody")}</p>
      <Button variant="primary" size="lg" onClick={refresh}>
        {t("driver.retry")}
      </Button>
    </div>
  );
}
