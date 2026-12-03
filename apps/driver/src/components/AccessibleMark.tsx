import { useTranslation } from "react-i18next";

/** Wheelchair bay, blue on the model's stickers. */
export function AccessibleMark() {
  const { t } = useTranslation();
  return (
    <span
      role="img"
      aria-label={t("slot.accessible")}
      title={t("slot.accessible")}
      className="inline-flex size-5 shrink-0 items-center justify-center rounded-[5px] bg-blue-600 text-[13px] leading-none text-white"
    >
      ♿
    </span>
  );
}
