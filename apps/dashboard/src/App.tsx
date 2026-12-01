import React, { useState, useSyncExternalStore } from "react";
import {
  carArrives,
  carLeaves,
  fillParking,
  getState,
  manualGateControl,
  resetState,
  setGateMode,
  setSelectedParking,
  subscribe,
  toggleSensorsOffline,
  toggleSlotState,
  type ParkingId,
} from "./demo/store";

import { ActivityLog } from "./components/ActivityLog";
import { DemoBar } from "./components/DemoBar";
import { Esp32Telemetry } from "./components/Esp32Telemetry";
import { GateControlWidget } from "./components/GateControlWidget";
import { Header } from "./components/Header";
import { Sidebar } from "./components/Sidebar";
import { SlotMatrix } from "./components/SlotMatrix";
import { StatCards } from "./components/StatCards";

export function App() {
  const [currentTab, setCurrentTab] = useState("overview");
  const [lang, setLang] = useState<"mn" | "en">("mn");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const state = useSyncExternalStore(subscribe, getState);

  const currentParking = state.parkings[state.selectedParkingId];

  return (
    <div className="flex min-h-dvh lg:h-screen w-full overflow-x-hidden bg-slate-50 font-sans text-navy-900">
      {/* 1. Left Sidebar Navigation & Mobile Drawer */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        esp32Online={state.esp32.online}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* 2. Main Container */}
      <div className="flex flex-1 flex-col min-w-0 lg:overflow-hidden">
        {/* Top Header */}
        <Header
          selectedParkingId={state.selectedParkingId}
          onSelectParking={setSelectedParking}
          socketConnected={state.socketUp}
          lang={lang}
          onToggleLang={() => setLang(lang === "mn" ? "en" : "mn")}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        {/* Scrollable Dashboard Body */}
        <main className="flex-1 lg:overflow-y-auto p-4 sm:p-6 lg:p-8 pb-24 space-y-5 sm:space-y-6">
          {/* Top KPI Cards (Always visible or in overview) */}
          <StatCards
            parking={currentParking}
            gatePosition={state.gatePosition}
            todayEntries={142}
          />

          {/* Conditional Views based on selected Tab */}
          {currentTab === "overview" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Slot Matrix (7 cols) */}
              <div className="lg:col-span-7 space-y-6">
                <SlotMatrix
                  slots={currentParking.slots}
                  onToggleSlot={(slotId) => toggleSlotState(state.selectedParkingId, slotId)}
                />
                <Esp32Telemetry
                  esp32={state.esp32}
                  onToggleOffline={toggleSensorsOffline}
                />
              </div>

              {/* Right Column: Gate Control & Activity Feed (5 cols) */}
              <div className="lg:col-span-5 space-y-6">
                <GateControlWidget
                  parking={currentParking}
                  gatePosition={state.gatePosition}
                  gateMode={state.gateMode}
                  onToggleGate={manualGateControl}
                  onSetGateMode={setGateMode}
                />
                <ActivityLog events={state.events} />
              </div>
            </div>
          )}

          {currentTab === "gate" && (
            <div className="max-w-4xl mx-auto space-y-6">
              <GateControlWidget
                parking={currentParking}
                gatePosition={state.gatePosition}
                gateMode={state.gateMode}
                onToggleGate={manualGateControl}
                onSetGateMode={setGateMode}
              />
              <ActivityLog events={state.events.filter((e) => e.type === "gate")} />
            </div>
          )}

          {currentTab === "slots" && (
            <div className="max-w-5xl mx-auto space-y-6">
              <SlotMatrix
                slots={currentParking.slots}
                onToggleSlot={(slotId) => toggleSlotState(state.selectedParkingId, slotId)}
              />
            </div>
          )}

          {currentTab === "logs" && (
            <div className="max-w-4xl mx-auto space-y-6">
              <ActivityLog events={state.events} />
            </div>
          )}

          {currentTab === "devices" && (
            <div className="max-w-4xl mx-auto space-y-6">
              <Esp32Telemetry
                esp32={state.esp32}
                onToggleOffline={toggleSensorsOffline}
              />
            </div>
          )}
        </main>
      </div>

      {/* Floating Demo Simulator Panel */}
      <DemoBar
        selectedParkingId={state.selectedParkingId}
        onCarArrives={carArrives}
        onCarLeaves={carLeaves}
        onFill={fillParking}
        onToggleOffline={toggleSensorsOffline}
        onReset={resetState}
        sensorsOffline={state.sensorsOffline}
      />
    </div>
  );
}
