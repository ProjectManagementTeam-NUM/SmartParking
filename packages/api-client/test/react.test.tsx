import type { ParkingDetail, ParkingSummary } from "@smart-parking/shared";
import { QueryClient } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import type { ApiClient, RealtimeSocket } from "../src";
import {
  ApiProvider,
  useParking,
  useParkingDetails,
  useParkingRoom,
  useParkings,
  useRealtimeStatus,
} from "../src/react";

const parkingB: ParkingSummary = {
  id: "B",
  name: "Parking B",
  address: "x",
  lat: 0,
  lng: 0,
  freeCount: 1,
  totalCount: 6,
  status: "AVAILABLE",
};

const parkingBDetail: ParkingDetail = { ...parkingB, slots: [], gate: null };

function fakeSocket() {
  const handlers = new Map<string, Set<(...args: unknown[]) => void>>();
  const socket = {
    on(event: string, handler: (...args: unknown[]) => void) {
      if (!handlers.has(event)) handlers.set(event, new Set());
      handlers.get(event)!.add(handler);
      return socket;
    },
    off(event: string, handler: (...args: unknown[]) => void) {
      handlers.get(event)?.delete(handler);
      return socket;
    },
    emit: vi.fn(),
    fire(event: string, ...args: unknown[]) {
      handlers.get(event)?.forEach((handler) => handler(...args));
    },
  };
  return socket;
}

function setup() {
  const client: ApiClient = {
    getParkings: vi.fn().mockResolvedValue([parkingB]),
    getParking: vi.fn().mockResolvedValue(parkingBDetail),
  };
  const socket = fakeSocket();
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ApiProvider
      client={client}
      queryClient={queryClient}
      socket={socket as unknown as RealtimeSocket}
    >
      {children}
    </ApiProvider>
  );
  return { client, socket, wrapper };
}

describe("useParkings", () => {
  it("loads parkings through the client", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useParkings(), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual([parkingB]));
  });

  it("refetches when the server pushes parking.updated", async () => {
    const { client, socket, wrapper } = setup();
    const { result } = renderHook(() => useParkings(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    socket.fire("parking.updated", { id: "B", freeCount: 0, status: "FULL" });

    await waitFor(() => expect(client.getParkings).toHaveBeenCalledTimes(2));
  });

  it("refetches after the socket reconnects", async () => {
    const { client, socket, wrapper } = setup();
    const { result } = renderHook(() => useParkings(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    socket.fire("connect");

    await waitFor(() => expect(client.getParkings).toHaveBeenCalledTimes(2));
  });
});

describe("useParking", () => {
  it("loads one parking and refetches it on parking.updated", async () => {
    const { client, socket, wrapper } = setup();
    const { result } = renderHook(() => useParking("B"), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual(parkingBDetail));
    expect(client.getParking).toHaveBeenCalledWith("B");

    socket.fire("parking.updated", { id: "B", freeCount: 0, status: "FULL" });

    await waitFor(() => expect(client.getParking).toHaveBeenCalledTimes(2));
  });
});

describe("useParkingDetails", () => {
  it("loads each parking and refetches them on parking.updated", async () => {
    const { client, socket, wrapper } = setup();
    const { result } = renderHook(() => useParkingDetails(["B"]), { wrapper });
    await waitFor(() => expect(result.current[0]?.data).toEqual(parkingBDetail));

    socket.fire("parking.updated", { id: "B", freeCount: 0, status: "FULL" });

    await waitFor(() => expect(client.getParking).toHaveBeenCalledTimes(2));
  });
});

describe("useRealtimeStatus", () => {
  it("follows the socket: disconnected on drop or failed connect, connected again after", () => {
    const { socket, wrapper } = setup();
    const { result } = renderHook(() => useRealtimeStatus(), { wrapper });
    expect(result.current).toBe("connected");

    act(() => socket.fire("disconnect"));
    expect(result.current).toBe("disconnected");

    act(() => socket.fire("connect"));
    expect(result.current).toBe("connected");

    act(() => socket.fire("connect_error"));
    expect(result.current).toBe("disconnected");
  });
});

describe("useParkingRoom", () => {
  it("subscribes to the parking room, and again after a reconnect", () => {
    const { socket, wrapper } = setup();
    renderHook(() => useParkingRoom("B"), { wrapper });
    expect(socket.emit).toHaveBeenCalledWith("subscribe", { parkingId: "B" });

    act(() => socket.fire("connect"));
    expect(socket.emit).toHaveBeenCalledTimes(2);
  });

  it("does nothing without a parking", () => {
    const { socket, wrapper } = setup();
    renderHook(() => useParkingRoom(null), { wrapper });
    expect(socket.emit).not.toHaveBeenCalled();
  });
});

describe("slot.updated", () => {
  it("refetches the parking the slot belongs to", async () => {
    const { client, socket, wrapper } = setup();
    const { result } = renderHook(() => useParking("B"), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual(parkingBDetail));

    socket.fire("slot.updated", { id: "B1", parkingId: "B", state: "UNKNOWN" });

    await waitFor(() => expect(client.getParking).toHaveBeenCalledTimes(2));
  });
});
