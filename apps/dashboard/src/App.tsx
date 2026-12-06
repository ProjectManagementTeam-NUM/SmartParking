import {
  queryKeys,
  useApiClient,
  useDevices,
  useEvents,
  useParking,
  useParkingRoom,
  useParkings,
  useRealtimeStatus,
} from "@smart-parking/api-client/react";
import type { Slot, SlotState } from "@smart-parking/shared";
import { ParkingCard } from "@smart-parking/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityLog } from "./components/ActivityLog";
import { Esp32Telemetry } from "./components/Esp32Telemetry";
import { Header } from "./components/Header";
import { Sidebar } from "./components/Sidebar";
import { SlotMatrix } from "./components/SlotMatrix";
import { StatCards } from "./components/StatCards";

export function App() {
  const { t } = useTranslation();
  const client = useApiClient();
  const queryClient = useQueryClient();
  const [currentTab, setCurrentTab] = useState("overview");
  const [selectedId, setSelectedId] = useState<string>("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const parkings = useParkings();
  const devices = useDevices();
  const events = useEvents(50);
  const realtimeStatus = useRealtimeStatus();

  const activeParkingId = selectedId || parkings.data?.[0]?.id || "A";
  const parkingDetail = useParking(activeParkingId);
  useParkingRoom(activeParkingId);

  const overrideMutation = useMutation({
    mutationFn: ({ slotId, state }: { slotId: string; state: SlotState }) => {
      if (!client.overrideSlot) {
        return Promise.reject(new Error("overrideSlot not supported"));
      }
      return client.overrideSlot(slotId, state);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.parkings });
      void queryClient.invalidateQueries({ queryKey: queryKeys.parking(activeParkingId) });
      void queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });

  const handleOverrideSlot = (slot: Slot) => {
    const nextState: SlotState = slot.state === "FREE" ? "OCCUPIED" : "FREE";
    overrideMutation.mutate({ slotId: slot.id, state: nextState });
  };

  return (
    <div className="flex min-h-dvh lg:h-screen w-full overflow-x-hidden bg-slate-50 font-sans text-navy-900">
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        devices={devices.data ?? []}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0 lg:overflow-hidden">
        <Header
          parkings={parkings.data ?? []}
          selectedParkingId={activeParkingId}
          onSelectParking={setSelectedId}
          realtimeStatus={realtimeStatus}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 lg:overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6">
          {parkings.isPending && <p className="text-slate-500">{t("common.loading")}</p>}

          {parkings.isError && (
            <p role="alert" className="rounded-lg bg-occupied-bg p-3 text-occupied-text">
              {t("common.error")}
            </p>
          )}

          {parkings.data && (
            <>
              <section aria-labelledby="sites-heading" className="space-y-3">
                <h2
                  id="sites-heading"
                  className="text-xs font-semibold tracking-wide text-slate-500 uppercase"
                >
                  {t("dashboard.sites")}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {parkings.data.map((parking) => (
                    <div
                      key={parking.id}
                      onClick={() => setSelectedId(parking.id)}
                      className={`cursor-pointer rounded-xl transition-all ${
                        activeParkingId === parking.id ? "ring-2 ring-blue-600" : ""
                      }`}
                    >
                      <ParkingCard parking={parking} />
                    </div>
                  ))}
                </div>
              </section>

              {parkingDetail.data && (
                <StatCards parking={parkingDetail.data} events={events.data ?? []} />
              )}

              {currentTab === "overview" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 space-y-6">
                    {parkingDetail.data && (
                      <SlotMatrix
                        parking={parkingDetail.data}
                        onOverrideSlot={handleOverrideSlot}
                        overridingSlotId={
                          overrideMutation.isPending ? overrideMutation.variables?.slotId : null
                        }
                      />
                    )}
                    <Esp32Telemetry devices={devices.data ?? []} isLoading={devices.isPending} />
                  </div>

                  <div className="lg:col-span-5 space-y-6">
                    <ActivityLog events={events.data ?? []} isLoading={events.isPending} />
                  </div>
                </div>
              )}

              {currentTab === "slots" && parkingDetail.data && (
                <div className="max-w-3xl">
                  <SlotMatrix
                    parking={parkingDetail.data}
                    onOverrideSlot={handleOverrideSlot}
                    overridingSlotId={
                      overrideMutation.isPending ? overrideMutation.variables?.slotId : null
                    }
                  />
                </div>
              )}

              {currentTab === "logs" && (
                <div className="max-w-4xl">
                  <ActivityLog events={events.data ?? []} isLoading={events.isPending} />
                </div>
              )}

              {currentTab === "devices" && (
                <div className="max-w-4xl">
                  <Esp32Telemetry devices={devices.data ?? []} isLoading={devices.isPending} />
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
