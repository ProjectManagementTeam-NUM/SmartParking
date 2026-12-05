import { LanguageToggle } from "@smart-parking/ui";
import { useTranslation } from "react-i18next";
import chevronLeftUrl from "./assets/chevron-left.svg";
import { Logo } from "./components/Logo";

/**
 * Phone: the logo on the list, a back link on a parking's screen. Desktop shows the list and the
 * parking side by side, so it always shows the logo. The language switch is on both.
 */
export function PageHeader({ back = false }: { back?: boolean }) {
  const { t } = useTranslation();
  return (
    <header className="flex items-center justify-between gap-3">
      {back && (
        <a
          href="#/"
          className="-ml-1 flex min-h-11 items-center gap-1 rounded-ds-sm pr-1 pl-1 text-body-s font-medium text-blue-600 lg:hidden"
        >
          <img src={chevronLeftUrl} alt="" width={20} height={20} />
          {t("driver.back")}
        </a>
      )}
      <div className={back ? "hidden lg:block" : ""}>
        <Logo />
      </div>
      <LanguageToggle variant="subtle" />
    </header>
  );
}
