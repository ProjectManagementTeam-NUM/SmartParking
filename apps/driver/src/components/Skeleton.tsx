/** Placeholder with the shape of a ParkingSiteCard. */
export function SkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="flex animate-pulse flex-col gap-3 rounded-ds-lg border border-line bg-surface p-4 shadow-e1"
    >
      <div className="flex items-center gap-3.5">
        <div className="size-16 shrink-0 rounded-[10px] bg-subtle" />
        <div className="flex flex-1 flex-col gap-2">
          <div className="h-3 w-[140px] max-w-full rounded-[6px] bg-subtle" />
          <div className="h-3 w-[200px] max-w-full rounded-[6px] bg-subtle" />
          <div className="h-3 w-[90px] rounded-[6px] bg-subtle" />
        </div>
      </div>
      <div className="h-1.5 rounded-[3px] bg-subtle" />
    </div>
  );
}
