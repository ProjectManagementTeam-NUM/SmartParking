import { LanguageToggle } from "@smart-parking/ui";
import { useTranslation } from "react-i18next";
import { ConnectionBanner } from "./ConnectionBanner";
import { useGeolocation, useSelectedParkingId } from "./hooks";
import { ParkingDetail } from "./ParkingDetail";
import { ParkingList } from "./ParkingList";

export function App() {
  const { t } = useTranslation();
  const selectedId = useSelectedParkingId();
  const position = useGeolocation();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="flex items-center justify-between bg-brand px-4 py-3 text-white">
        <h1 className="text-lg font-semibold">{t("app.driverTitle")}</h1>
        <LanguageToggle />
      </header>
      <ConnectionBanner />
      <main className="mx-auto max-w-md space-y-3 p-4">
        {selectedId ? (
          <ParkingDetail id={selectedId} position={position} />
        ) : (
          <ParkingList position={position} />
        )}
      </main>
    </div>
  );
}
