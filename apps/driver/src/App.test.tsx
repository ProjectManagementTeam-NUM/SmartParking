import { ApiError, type ApiClient, type RealtimeSocket } from "@smart-parking/api-client";
import { ApiProvider } from "@smart-parking/api-client/react";
import { initI18n } from "@smart-parking/i18n";
import type { ParkingDetail, ParkingSummary, Slot, SlotState } from "@smart-parking/shared";
import { QueryClient } from "@tanstack/react-query";
import { act, render, screen, within } from "@testing-library/react";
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
const parkings = [parkingA, parkingB];

function slots(parkingId: string, states: SlotState[]): Slot[] {
  return states.map((state, index) => ({
    id: `${parkingId}${index + 1}`,
    parkingId,
    label: `${parkingId}${index + 1}`,
    state,
    source: "SIMULATED",
    deviceId: "simulator",
    updatedAt: "2026-10-13T00:00:00.000Z",
  }));
}

const details: Record<string, ParkingDetail> = {
  A: {
    ...parkingA,
    slots: slots("A", ["OCCUPIED", "UNKNOWN", "FREE", "FREE", "FREE", "FREE"]),
    gate: { parkingId: "A", position: "OPEN", lastDecision: "OPENED", lastDecisionAt: null },
  },
  B: {
    ...parkingB,
    slots: slots("B", Array<SlotState>(6).fill("OCCUPIED")),
    gate: { parkingId: "B", position: "CLOSED", lastDecision: "DENIED", lastDecisionAt: null },
  },
};

function fakeSocket() {
  const handlers = new Map<string, Set<() => void>>();
  return {
    on(event: string, handler: () => void) {
      if (!handlers.has(event)) handlers.set(event, new Set());
      handlers.get(event)!.add(handler);
      return this;
    },
    off(event: string, handler: () => void) {
      handlers.get(event)?.delete(handler);
      return this;
    },
    fire(event: string) {
      handlers.get(event)?.forEach((handler) => handler());
    },
  };
}

function renderApp(overrides: Partial<ApiClient> = {}) {
  const client: ApiClient = {
    getParkings: vi.fn().mockResolvedValue(parkings),
    getParking: vi.fn((id: string) =>
      details[id] ? Promise.resolve(details[id]) : Promise.reject(new ApiError(404, "not found")),
    ),
    ...overrides,
  };
  const socket = fakeSocket();
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <I18nextProvider i18n={initI18n()}>
      <ApiProvider
        client={client}
        queryClient={queryClient}
        socket={socket as unknown as RealtimeSocket}
      >
        <App />
      </ApiProvider>
    </I18nextProvider>,
  );
  return { client, socket };
}

describe("Driver App: parking list", () => {
  it("lists both parkings with live availability in Mongolian", async () => {
    renderApp();
    expect(screen.getByRole("heading", { name: "Сул зогсоол хайх" })).toBeInTheDocument();
    expect(await screen.findByRole("article", { name: "Parking A" })).toHaveTextContent("4/6 сул");
    expect(screen.getByRole("article", { name: "Parking B" })).toHaveTextContent("Дүүрсэн");
    expect(screen.getByText("Шууд")).toBeInTheDocument();
  });

  it("shows an error alert instead of a blank screen when the API is down", async () => {
    renderApp({
      getParkings: vi.fn().mockRejectedValue(new ApiError(502, "Request failed: 502")),
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("Мэдээлэл ачаалж чадсангүй");
  });

  it("warns that data may be stale while the socket is down", async () => {
    const { socket } = renderApp();
    await screen.findByRole("article", { name: "Parking A" });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    act(() => socket.fire("disconnect"));
    expect(screen.getByRole("status")).toHaveTextContent("Дахин холбогдож байна…");
    expect(screen.getByRole("status")).toHaveTextContent("секундын өмнө шинэчлэгдсэн");
    expect(screen.queryByText("Шууд")).not.toBeInTheDocument();

    act(() => socket.fire("connect"));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});

describe("Driver App: parking detail", () => {
  it("opens a parking with its slot grid, one suggested slot and the gate", async () => {
    renderApp();
    await userEvent.click(await screen.findByRole("article", { name: "Parking A" }));

    const detail = await screen.findByRole("region", { name: "Parking A" });
    const grid = within(detail).getByRole("list", { name: "Зогсоолын байрууд" });
    expect(within(grid).getAllByRole("group")).toHaveLength(6);
    expect(within(grid).getByRole("group", { name: "A1" })).toHaveTextContent("Эзэлсэн");
    expect(within(grid).getByRole("group", { name: "A2" })).toHaveTextContent("Тодорхойгүй");
    // Lowest-numbered FREE slot is the one to take.
    expect(within(grid).getByRole("group", { name: "A3" })).toHaveTextContent("Энд зогс");
    expect(within(grid).getAllByText("Энд зогс")).toHaveLength(1);
    expect(detail).toHaveTextContent("Орох хаалт");
    expect(detail).toHaveTextContent("Нээлттэй");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("suggests the other site when the selected one is FULL, and switches to it", async () => {
    window.location.hash = "#/parking/B";
    renderApp();

    const banner = await screen.findByRole("alert");
    expect(banner).toHaveTextContent("Parking B дүүрсэн байна");
    expect(banner).toHaveTextContent("Parking A: 4 сул байр байна");
    expect(screen.queryByText("Энд зогс")).not.toBeInTheDocument();

    await userEvent.click(within(banner).getByRole("link", { name: "Parking A руу шилжих" }));
    expect(await screen.findByRole("region", { name: "Parking A" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("says so when every other site is full too", async () => {
    window.location.hash = "#/parking/B";
    renderApp({
      getParkings: vi
        .fn()
        .mockResolvedValue([{ ...parkingA, freeCount: 0, status: "FULL" }, parkingB]),
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("Одоогоор өөр сул зогсоол алга");
  });

  it("goes back to the list", async () => {
    window.location.hash = "#/parking/A";
    renderApp();
    await userEvent.click(await screen.findByRole("link", { name: /Бүх зогсоол/ }));
    expect(await screen.findByRole("article", { name: "Parking B" })).toBeInTheDocument();
  });

  it("reports an unknown parking id", async () => {
    window.location.hash = "#/parking/Z";
    renderApp();
    expect(await screen.findByRole("alert")).toHaveTextContent("Ийм зогсоол олдсонгүй");
  });
});
