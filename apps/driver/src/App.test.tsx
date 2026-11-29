import { ApiError, type ApiClient, type RealtimeSocket } from "@smart-parking/api-client";
import { ApiProvider } from "@smart-parking/api-client/react";
import { initI18n } from "@smart-parking/i18n";
import type { ParkingDetail, ParkingSummary, Slot, SlotState } from "@smart-parking/shared";
import { QueryClient } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { afterEach, describe, expect, it, vi } from "vitest";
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
    source: index === 0 ? "LIVE" : "SIMULATED",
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
    gate: {
      parkingId: "B",
      position: "CLOSED",
      lastDecision: "DENIED",
      lastDecisionAt: "2026-10-13T06:06:00.000Z",
    },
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
    emit: vi.fn(),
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

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Driver App: parking list", () => {
  it("lists both parkings with live availability in Mongolian", async () => {
    renderApp();
    expect(screen.getByRole("heading", { name: "Ойролцоох зогсоол" })).toBeInTheDocument();
    const cardA = await screen.findByRole("article", { name: "Parking A" });
    expect(cardA).toHaveTextContent("4/6 сул");
    expect(cardA).toHaveTextContent("Сул байртай");
    expect(screen.getByRole("article", { name: "Parking B" })).toHaveTextContent("Дүүрсэн");
    expect(screen.getByText("Шууд холбогдсон")).toBeInTheDocument();
    expect(screen.getByText("2 байрлал")).toBeInTheDocument();
  });

  it("draws a 6-slot strip per card from the parking's slots", async () => {
    renderApp();
    const cardA = await screen.findByRole("article", { name: "Parking A" });
    await waitFor(() => expect(cardA.querySelectorAll("[data-state]")).toHaveLength(6));
    const states = [...cardA.querySelectorAll("[data-state]")].map((el) =>
      el.getAttribute("data-state"),
    );
    expect(states).toEqual(["OCCUPIED", "UNKNOWN", "FREE", "FREE", "FREE", "FREE"]);
    // A2 is UNKNOWN, so the grey-bar note explains it.
    expect(screen.getByText(/Саарал зураас/)).toBeInTheDocument();
  });

  it("recommends the site that has free slots and links to it", async () => {
    renderApp();
    const card = await screen.findByRole("region", { name: "Parking A" });
    expect(card).toHaveTextContent("Танд санал болгож байна");
    expect(card).toHaveTextContent("4 сул байр байна.");
    await userEvent.click(within(card).getByRole("link", { name: "Parking A-г харах" }));
    expect(await screen.findByRole("region", { name: "Parking A" })).toHaveTextContent("сул байр");
    expect(window.location.hash).toBe("#/parking/A");
  });

  it("warns about the last one free slot", async () => {
    renderApp({
      getParkings: vi.fn().mockResolvedValue([{ ...parkingA, freeCount: 1 }, parkingB]),
    });
    expect(await screen.findByRole("region", { name: "Parking A" })).toHaveTextContent(
      "Ганц сул байр үлдсэн тул хурдан шийдээрэй.",
    );
  });

  it("shows skeleton cards while loading", () => {
    renderApp({ getParkings: vi.fn(() => new Promise<ParkingSummary[]>(() => {})) });
    expect(screen.getByText("Ачаалж байна…")).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  it("shows an error with a retry button instead of a blank screen when the API is down", async () => {
    const getParkings = vi
      .fn()
      .mockRejectedValueOnce(new ApiError(502, "Request failed: 502"))
      .mockResolvedValue(parkings);
    renderApp({ getParkings });
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Мэдээлэл ачаалж чадсангүй");
    await userEvent.click(within(alert).getByRole("button", { name: "Дахин оролдох" }));
    expect(await screen.findByRole("article", { name: "Parking A" })).toBeInTheDocument();
    expect(getParkings).toHaveBeenCalledTimes(2);
  });

  it("warns that data may be stale while the socket is down, and can refetch", async () => {
    const { client, socket } = renderApp();
    await screen.findByRole("article", { name: "Parking A" });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    act(() => socket.fire("disconnect"));
    const banner = screen.getByRole("status");
    expect(banner).toHaveTextContent("Дахин холбогдож байна…");
    expect(banner).toHaveTextContent("секундын өмнө шинэчлэгдсэн");
    expect(screen.queryByText("Шууд холбогдсон")).not.toBeInTheDocument();
    expect(screen.queryByText("Танд санал болгож байна")).not.toBeInTheDocument();

    await userEvent.click(within(banner).getByRole("button", { name: "Одоо дахин оролдох" }));
    await waitFor(() => expect(client.getParkings).toHaveBeenCalledTimes(2));

    act(() => socket.fire("connect"));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("says offline when the browser has no network", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    renderApp();
    await screen.findByRole("article", { name: "Parking A" });
    expect(screen.getByRole("status")).toHaveTextContent("Холболт тасарсан");
  });

  it("switches every label to English", async () => {
    renderApp();
    await screen.findByRole("article", { name: "Parking A" });
    await userEvent.click(screen.getByRole("button", { name: "EN" }));
    expect(screen.getByRole("heading", { name: "Nearby parking" })).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Parking A" })).toHaveTextContent("4/6 free");
  });
});

describe("Driver App: parking detail", () => {
  it("opens a parking with its slot map, one suggested slot and the gate", async () => {
    const { socket } = renderApp();
    await userEvent.click(await screen.findByRole("article", { name: "Parking A" }));

    const detail = await screen.findByRole("region", { name: "Parking A" });
    expect(socket.emit).toHaveBeenCalledWith("subscribe", { parkingId: "A" });
    expect(within(detail).getByRole("heading", { level: 1 })).toHaveTextContent("Parking A");
    expect(detail).toHaveTextContent("4/6сул байр");
    const grid = within(detail).getByRole("list", { name: "Зогсоолын байрууд" });
    expect(grid.querySelectorAll("[data-state]")).toHaveLength(6);
    expect(within(grid).getByRole("group", { name: "A1, Эзэлсэн" })).toHaveTextContent("Бодит");
    expect(within(grid).getByRole("group", { name: "A2, Тодорхойгүй" })).toHaveTextContent(
      "Симуляци",
    );
    // Lowest-numbered FREE slot is the one to take.
    expect(within(grid).getByRole("button", { name: "A3, Сул" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(within(grid).getByRole("button", { name: "A3, Сул" })).toHaveTextContent("Энд зогс");
    expect(within(grid).getAllByText("Энд зогс")).toHaveLength(1);
    expect(
      within(detail).getByRole("heading", { name: "Санал болгосон байр: A3" }),
    ).toBeInTheDocument();
    expect(detail).toHaveTextContent("Орох хаалт");
    expect(detail).toHaveTextContent("Нээлттэй");
    expect(detail).toHaveTextContent("Нэвтрүүлсэн");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("lets the driver pick another free slot and confirm it", async () => {
    window.location.hash = "#/parking/A";
    renderApp();
    const grid = await screen.findByRole("list", { name: "Зогсоолын байрууд" });
    await userEvent.click(within(grid).getByRole("button", { name: "A5, Сул" }));

    expect(within(grid).getByRole("button", { name: "A5, Сул" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(within(grid).getByRole("button", { name: "A3, Сул" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("heading", { name: "Таны сонгосон байр: A5" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "A5 байрыг сонгох" }));
    expect(screen.getByText("A5 байр таных. Орох хаалт руу явна уу.")).toBeInTheDocument();
  });

  it("suggests the other site when the selected one is FULL, and switches to it", async () => {
    window.location.hash = "#/parking/B";
    renderApp();

    const banner = await screen.findByRole("alert");
    expect(banner).toHaveTextContent("Parking B дүүрсэн байна");
    expect(banner).toHaveTextContent("Parking A-д 4 сул байр байна.");
    expect(banner).toHaveTextContent("Орцны хаалт таныг нэвтрүүлэхгүй.");
    expect(screen.queryByText("Энд зогс")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /байрыг сонгох/ })).not.toBeInTheDocument();
    expect(screen.getByText("Орох хаалт хаалттай")).toBeInTheDocument();
    expect(screen.getByText(/Сүүлийн шийдвэр: Татгалзсан, \d\d:\d\d/)).toBeInTheDocument();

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
