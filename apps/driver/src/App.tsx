import { useParkings } from "@smart-parking/api-client/react";
import { useEffect } from "react";
import { ConnectionBanner, LiveStatus } from "./ConnectionBanner";
import { useConnection, useGeolocation, useSelectedParkingId } from "./hooks";
import { pickNearestAvailable, sortByDistance } from "./nearby";
import { ParkingDetail } from "./ParkingDetail";
import { ParkingList } from "./ParkingList";
import { PageHeader } from "./PageHeader";

/**
 * Phone (< 1024 px): one column, the list or the open parking (Figma frames). Tablet widens it to
 * 640 px. Desktop (lg): header and connection banner full width, the list on the left and a parking
 * on the right: the open one, or the recommended one before the driver picks.
 *
 * Both panes are always rendered and only hidden with CSS, so behaviour (and the tests) do not
 * depend on the screen width.
 */
export function App() {
  const selectedId = useSelectedParkingId();
  const position = useGeolocation();
  const parkings = useParkings();
  const connection = useConnection();

  const sorted = parkings.data ? sortByDistance(parkings.data, position) : [];
  const shownId = selectedId ?? (pickNearestAvailable(sorted, position) ?? sorted[0])?.id ?? null;

  useEffect(() => {
    window.scrollTo?.({ top: 0 });
  }, [selectedId]);

  return (
    <div
      className={`mx-auto flex min-h-dvh w-full max-w-[430px] flex-col px-4 pt-[max(16px,env(safe-area-inset-top))] pb-[calc(24px+env(safe-area-inset-bottom))] md:max-w-[640px] lg:max-w-[1200px] lg:gap-5 lg:px-8 lg:pt-6 ${selectedId ? "gap-3.5" : "gap-4"}`}
    >
      <PageHeader back={Boolean(selectedId)} />
      {connection === "live" ? (
        <LiveStatus
          updatedAt={parkings.dataUpdatedAt}
          className={selectedId ? "hidden lg:flex" : ""}
        />
      ) : (
        <ConnectionBanner state={connection} updatedAt={parkings.dataUpdatedAt} />
      )}

      <div className="lg:grid lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start lg:gap-8">
        <div className={`flex-col gap-4 ${selectedId ? "hidden lg:flex" : "flex"}`}>
          <ParkingList position={position} selectedId={selectedId} />
        </div>
        {shownId && (
          <div
            className={`flex-col gap-3.5 lg:sticky lg:top-6 ${selectedId ? "flex" : "hidden lg:flex"}`}
          >
            <ParkingDetail
              key={shownId}
              id={shownId}
              position={position}
              parkings={parkings.data ?? []}
            />
          </div>
        )}
      </div>
    </div>
  );
}
