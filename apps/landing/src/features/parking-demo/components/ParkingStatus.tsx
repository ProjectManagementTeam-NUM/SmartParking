type ParkingStatusProps = { availableCount: number };

export function ParkingStatus({ availableCount }: ParkingStatusProps) {
  const isAvailable = availableCount > 0;
  return <span className={`status-badge ${isAvailable ? "status-badge--available" : "status-badge--full"}`}><i />{isAvailable ? "Сул байртай" : "Дүүрсэн"}</span>;
}
