import { useEffect } from "react";
import { useGeolocation, useSelectedParkingId } from "./hooks";
import { ParkingDetail } from "./ParkingDetail";
import { ParkingList } from "./ParkingList";

export function App() {
  const selectedId = useSelectedParkingId();
  const position = useGeolocation();

  useEffect(() => {
    window.scrollTo?.({ top: 0 });
  }, [selectedId]);

  return (
    <div
      className={`mx-auto flex min-h-dvh w-full max-w-[430px] flex-col px-4 pt-4 pb-6 ${selectedId ? "gap-3.5" : "gap-4"}`}
    >
      {selectedId ? (
        <ParkingDetail key={selectedId} id={selectedId} position={position} />
      ) : (
        <ParkingList position={position} />
      )}
    </div>
  );
}
