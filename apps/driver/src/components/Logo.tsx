import sensorUrl from "../assets/sensor.svg";

/** Brand lockup: navy P mark with a blue sensor dot + wordmark. */
export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="relative size-8 shrink-0 overflow-hidden rounded-ds-sm bg-navy-900"
      >
        <span className="absolute top-0.5 left-[9px] text-h3 font-semibold text-white">P</span>
        <img src={sensorUrl} alt="" width={8} height={8} className="absolute top-1 left-5" />
      </span>
      <span className="text-h4 font-semibold whitespace-nowrap text-ink">Smart Parking</span>
    </div>
  );
}
