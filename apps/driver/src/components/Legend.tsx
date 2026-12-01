import { SlotState } from "@smart-parking/shared";
import { useTranslation } from "react-i18next";
import { StatusDot } from "./StatusDot";

export function Legend() {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
      {SlotState.options.map((state) => (
        <li
          key={state}
          className="flex items-center gap-1.5 text-label-s font-medium text-ink-muted"
        >
          <StatusDot state={state} />
          {t(`slot.state.${state}`)}
        </li>
      ))}
    </ul>
  );
}
