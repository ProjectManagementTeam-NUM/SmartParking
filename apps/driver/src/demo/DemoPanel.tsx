import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  carArrives,
  carLeaves,
  fill,
  getState,
  reset,
  setApiDown,
  setAuto,
  setSensorsOffline,
  setSocketUp,
  startAutoTraffic,
  subscribe,
} from "./store";

function Action({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-11 rounded-ds-md border border-line-strong bg-surface px-3 text-body-s font-medium text-ink active:opacity-80"
    >
      {children}
    </button>
  );
}

function Toggle({
  label,
  on,
  onChange,
}: {
  label: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 py-1 text-body-s text-ink">
      {label}
      <input
        type="checkbox"
        role="switch"
        checked={on}
        onChange={(event) => onChange(event.target.checked)}
        className="size-5 accent-blue-600"
      />
    </label>
  );
}

/**
 * Test controls for demo mode (`?demo`). Not part of the Figma design: a stand-in for the simulator,
 * the ESP32 gate and network failures, so every driver screen can be reached by hand.
 */
export function DemoPanel() {
  const [open, setOpen] = useState(false);
  const state = useSyncExternalStore(subscribe, getState);

  useEffect(() => startAutoTraffic(), []);

  return (
    <div className="fixed right-4 bottom-[calc(16px+env(safe-area-inset-bottom))] z-50 flex flex-col items-end gap-2">
      {open && (
        <div
          role="dialog"
          aria-label="Туршилтын удирдлага"
          className="max-h-[75dvh] w-[min(340px,calc(100vw-32px))] overflow-y-auto rounded-ds-lg border border-line bg-surface p-4 shadow-e2"
        >
          <p className="text-h4 font-semibold text-ink">Туршилтын горим</p>
          <p className="mb-3 text-label-s text-ink-muted">
            Backend, firmware-гүйгээр жишээ өгөгдлөөр ажиллаж байна.
          </p>

          {(["A", "B"] as const).map((id) => {
            const parking = state.parkings[id];
            return (
              <div key={id} className="mb-3 border-t border-line pt-3">
                <p className="mb-2 text-body-s font-semibold text-ink">
                  {parking.name}: {parking.freeCount}/{parking.totalCount} сул
                  {parking.gate?.lastDecision && (
                    <span className="font-normal text-ink-muted">
                      {" "}
                      · хаалт{" "}
                      {parking.gate.lastDecision === "OPENED" ? "нэвтрүүлсэн" : "татгалзсан"}
                    </span>
                  )}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Action onClick={() => carArrives(id)}>Хаалганд машин ирлээ</Action>
                  <Action onClick={() => carLeaves(id)}>Машин гарлаа</Action>
                  <Action onClick={() => fill(id)}>Дүүргэх</Action>
                </div>
              </div>
            );
          })}

          <div className="border-t border-line pt-2">
            <Toggle label="Realtime холболт (socket)" on={state.socketUp} onChange={setSocketUp} />
            <Toggle
              label="ESP32 мэдрэгч offline (>15 сек)"
              on={state.sensorsOffline}
              onChange={setSensorsOffline}
            />
            <Toggle label="API унасан" on={state.apiDown} onChange={setApiDown} />
            <Toggle
              label="Мэдрэгчтэй байр санамсаргүй өөрчлөгдөх"
              on={state.auto}
              onChange={setAuto}
            />
          </div>
          <div className="mt-3 flex justify-end">
            <Action onClick={reset}>Эхний төлөв рүү</Action>
          </div>
        </div>
      )}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="h-11 rounded-full bg-navy-900 px-4 text-body-s font-semibold text-white shadow-e2"
      >
        {open ? "Хаах" : "Демо"}
      </button>
    </div>
  );
}
