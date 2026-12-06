import { setLanguage, SUPPORTED_LANGUAGES } from "@smart-parking/i18n";
import { useTranslation } from "react-i18next";

export interface LanguageToggleProps {
  /** "onDark" sits on a coloured header; "subtle" is the light segmented control from the design system. */
  variant?: "onDark" | "subtle";
}

const styles = {
  onDark: {
    group: "rounded-lg bg-white/15 p-0.5",
    button: "rounded-md px-2 py-1 text-xs font-semibold",
    active: "bg-white text-brand",
    idle: "text-current",
  },
  subtle: {
    group: "gap-0.5 rounded-[10px] bg-subtle p-[3px]",
    // 32 px tall as designed; the ::before strip makes the touch target 44 px.
    button:
      "relative flex h-8 w-10 items-center justify-center rounded-[6px] text-xs leading-4 font-medium tracking-[0.1px] before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-['']",
    active:
      "bg-surface text-ink shadow-[0_2px_6px_0_rgb(11_27_58/0.04),0_1px_2px_0_rgb(11_27_58/0.06)]",
    idle: "text-ink-muted",
  },
};

export function LanguageToggle({ variant = "onDark" }: LanguageToggleProps) {
  const { t, i18n } = useTranslation();
  const style = styles[variant];
  return (
    <div role="group" aria-label={t("language.label")} className={`inline-flex ${style.group}`}>
      {SUPPORTED_LANGUAGES.map((lng) => {
        const active = i18n.language === lng;
        return (
          <button
            key={lng}
            type="button"
            aria-pressed={active}
            onClick={() => void setLanguage(i18n, lng)}
            className={`${style.button} ${active ? style.active : style.idle}`}
          >
            {t(`language.${lng}`)}
          </button>
        );
      })}
    </div>
  );
}
