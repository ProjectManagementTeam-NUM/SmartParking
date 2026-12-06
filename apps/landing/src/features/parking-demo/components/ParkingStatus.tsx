import { useTranslation } from "react-i18next";

type ParkingStatusProps = { availableCount: number };

export function ParkingStatus({ availableCount }: ParkingStatusProps) {
  const { t } = useTranslation();
  const isAvailable = availableCount > 0;
  return (
    <span
      className={`status-badge ${isAvailable ? "status-badge--available" : "status-badge--full"}`}
    >
      <i />
      {t(`parking.status.${isAvailable ? "AVAILABLE" : "FULL"}`)}
    </span>
  );
}
