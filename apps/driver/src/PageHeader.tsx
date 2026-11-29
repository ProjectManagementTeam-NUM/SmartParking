import { LanguageToggle } from "@smart-parking/ui";
import { useTranslation } from "react-i18next";
import chevronLeftUrl from "./assets/chevron-left.svg";
import { Logo } from "./components/Logo";

/** Logo on the list screens, a back link on a parking's screen; the language switch on both. */
export function PageHeader({ back = false }: { back?: boolean }) {
  const { t } = useTranslation();
  return (
    <header className="flex items-center justify-between gap-3">
      {back ? (
        <a
          href="#/"
          className="-ml-1 flex items-center gap-1 rounded-ds-sm py-2.5 pr-1 pl-1 text-body-s font-medium text-blue-600"
        >
          <img src={chevronLeftUrl} alt="" width={20} height={20} />
          {t("driver.back")}
        </a>
      ) : (
        <Logo />
      )}
      <LanguageToggle variant="subtle" />
    </header>
  );
}
