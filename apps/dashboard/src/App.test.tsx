import { ApiError, type ApiClient } from "@smart-parking/api-client";
import { ApiProvider } from "@smart-parking/api-client/react";
import { initI18n } from "@smart-parking/i18n";
import type {
  Device,
  EventRecord,
  ParkingDetail,
  ParkingSummary,
  Slot,
  SlotState,
} from "@smart-parking/shared";
import { QueryClient } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { describe, expect, it, vi } from "vitest";
import { App } from "./App";

const parkingA: ParkingSummary = {
  id: "A",
  name: "Parking A",
  address: "x",
  lat: 0,
  lng: 0,
  freeCount: 4,
  totalCount: 6,
  status: "AVAILABLE",
};
const parkingB: ParkingSummary = {
  id: "B",
  name: "Parking B",
  address: "y",
  lat: 0,
  lng: 0,
  freeCount: 0,
  totalCount: 6,
  status: "FULL",
};
const parkings: ParkingSummary[] = [parkingA, parkingB];

const LABELS: Record<string, string[]> = {
  A: ["A-04", "A-05", "A-01", "A-02", "A-03", "A-06"],
  B: ["B-02", "B-01", "B-03", "B-04", "B-05", "B-06"],
};
const LIVE_COUNT: Record<string, number> = { A: 2, B: 1 };

function makeSlots(parkingId: string, states: SlotState[]): Slot[] {
  return states.map((state, index) => ({
    id: `${parkingId}${index + 1}`,
    parkingId,
    label: LABELS[parkingId]![index]!,
    state,
    source: index < LIVE_COUNT[parkingId]! ? "LIVE" : "SIMULATED",
    deviceId: index < LIVE_COUNT[parkingId]! ? `esp32-${parkingId.toLowerCase()}` : "simulator",
    updatedAt: "2026-10-13T00:00:00.000Z",
  }));
}

const defaultDetailA: ParkingDetail = {
  ...parkingA,
  slots: makeSlots("A", ["OCCUPIED", "UNKNOWN", "FREE", "FREE", "FREE", "FREE"]),
  gate: {
    parkingId: "A",
    position: "OPEN",
    lastDecision: "OPENED",
    lastDecisionAt: "2026-10-13T06:00:00.000Z",
  },
};

const defaultDevices: Device[] = [
  {
    id: "esp32-a",
    parkingId: "A",
    lastSeenAt: "2026-10-13T06:00:00.000Z",
    firmwareVersion: "0.2.0-mpy",
    online: true,
  },
];

const defaultEvents: EventRecord[] = [
  {
    id: "evt-1",
    type: "gate.opened",
    parkingId: "A",
    slotId: null,
    deviceId: "esp32-a",
    payload: {},
    createdAt: "2026-10-13T06:00:00.000Z",
  },
];

function renderApp(overrides: Partial<ApiClient> = {}) {
  const client: ApiClient = {
    getParkings: vi.fn().mockResolvedValue(parkings),
    getParking: vi.fn().mockResolvedValue(defaultDetailA),
    getDevices: vi.fn().mockResolvedValue(defaultDevices),
    getEvents: vi.fn().mockResolvedValue(defaultEvents),
    overrideSlot: vi.fn().mockResolvedValue({ ...defaultDetailA.slots[2]!, state: "OCCUPIED" }),
    ...overrides,
  };
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return {
    client,
    ...render(
      <I18nextProvider i18n={initI18n()}>
        <ApiProvider client={client} queryClient={queryClient}>
          <App />
        </ApiProvider>
      </I18nextProvider>,
    ),
  };
}

describe("Dashboard App", () => {
  it("shows the operator title, site cards, and slots in model layout order", async () => {
    renderApp();
    expect(screen.getByRole("heading", { name: "Операторын самбар" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Зогсоолууд" })).toBeInTheDocument();
    expect(await screen.findByRole("article", { name: "Parking B" })).toHaveTextContent("0/6 сул");

    // Verify A-03 and A-06 are in the same row (A-06 next to A-03)
    const a03Btn = await screen.findByRole("button", { name: /A-03/ });
    const a06Btn = await screen.findByRole("button", { name: /A-06/ });
    expect(a03Btn.parentElement).toBe(a06Btn.parentElement);
  });

  it("shows an error alert when the API is down", async () => {
    renderApp({
      getParkings: vi.fn().mockRejectedValue(new ApiError(0, "Network error")),
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("Мэдээлэл ачаалж чадсангүй");
  });

  it("calls overrideSlot('A3', 'OCCUPIED') when clicking free simulated slot A-01 (id A3)", async () => {
    const overrideSlot = vi.fn().mockResolvedValue({
      ...defaultDetailA.slots[2]!,
      state: "OCCUPIED",
    });
    renderApp({ overrideSlot });

    // A3 has label A-01 and state FREE
    const slotBtn = await screen.findByRole("button", { name: /A-01 Сул/ });
    await userEvent.click(slotBtn);

    expect(overrideSlot).toHaveBeenCalledWith("A3", "OCCUPIED");
  });

  it("renders UNKNOWN slot with gray styling and 'Тодорхойгүй' label", async () => {
    renderApp();
    const unknownBtn = await screen.findByRole("button", { name: /A-05 Тодорхойгүй/ });
    expect(unknownBtn).toHaveClass("bg-unknown-bg");
    expect(unknownBtn).toHaveTextContent("Тодорхойгүй");
  });

  it("shows Offline status when ESP32 device is offline", async () => {
    renderApp({
      getDevices: vi.fn().mockResolvedValue([
        {
          id: "esp32-a",
          parkingId: "A",
          lastSeenAt: null,
          firmwareVersion: "0.2.0-mpy",
          online: false,
        },
      ]),
    });

    const offlineLabels = await screen.findAllByText(/Offline/);
    expect(offlineLabels.length).toBeGreaterThan(0);
  });
});
