import { SOCKET_CLIENT_EVENTS, SOCKET_EVENTS } from "@smart-parking/shared";
import { QueryClient, QueryClientProvider, useQueries, useQuery } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { ApiClient } from "./client";
import type { RealtimeSocket } from "./realtime";

export const queryKeys = {
  parkings: ["parkings"] as const,
  parking: (id: string) => ["parkings", id] as const,
  devices: ["devices"] as const,
  events: (limit: number) => ["events", limit] as const,
};

/** "disconnected" = the socket dropped, so what is on screen may be stale. */
export type RealtimeStatus = "connected" | "disconnected";

const ApiClientContext = createContext<ApiClient | null>(null);
const RealtimeStatusContext = createContext<RealtimeStatus>("connected");
const SocketContext = createContext<RealtimeSocket | null>(null);

export interface ApiProviderProps {
  client: ApiClient;
  queryClient: QueryClient;
  socket?: RealtimeSocket;
  children: ReactNode;
}

export function ApiProvider({ client, queryClient, socket, children }: ApiProviderProps) {
  const [status, setStatus] = useState<RealtimeStatus>("connected");

  useEffect(() => {
    if (!socket) return;
    // Server push = "something changed": refetch instead of patching caches by hand.
    // On (re)connect we may have missed events, so refetch too.
    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.parkings });
      void queryClient.invalidateQueries({ queryKey: queryKeys.devices });
      void queryClient.invalidateQueries({ queryKey: ["events"] });
    };
    // slot.updated only reaches the parking:<id> room (see useParkingRoom). It also covers changes
    // that leave freeCount alone (e.g. a slot going UNKNOWN), which never send parking.updated.
    const refreshParking = (slot: unknown) => {
      const parkingId = (slot as { parkingId?: unknown } | null)?.parkingId;
      void queryClient.invalidateQueries({
        queryKey: typeof parkingId === "string" ? queryKeys.parking(parkingId) : queryKeys.parkings,
      });
    };
    const refreshDevices = () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.devices });
    };
    const refreshEvents = () => {
      void queryClient.invalidateQueries({ queryKey: ["events"] });
    };
    const up = () => setStatus("connected");
    const down = () => setStatus("disconnected");
    socket.on(SOCKET_EVENTS.parkingUpdated, refresh);
    socket.on(SOCKET_EVENTS.slotUpdated, refreshParking);
    socket.on(SOCKET_EVENTS.deviceUpdated, refreshDevices);
    socket.on(SOCKET_EVENTS.eventCreated, refreshEvents);
    socket.on("connect", refresh);
    socket.on("connect", up);
    socket.on("disconnect", down);
    socket.on("connect_error", down);
    return () => {
      socket.off(SOCKET_EVENTS.parkingUpdated, refresh);
      socket.off(SOCKET_EVENTS.slotUpdated, refreshParking);
      socket.off(SOCKET_EVENTS.deviceUpdated, refreshDevices);
      socket.off(SOCKET_EVENTS.eventCreated, refreshEvents);
      socket.off("connect", refresh);
      socket.off("connect", up);
      socket.off("disconnect", down);
      socket.off("connect_error", down);
    };
  }, [socket, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <ApiClientContext.Provider value={client}>
        <SocketContext.Provider value={socket ?? null}>
          <RealtimeStatusContext.Provider value={status}>{children}</RealtimeStatusContext.Provider>
        </SocketContext.Provider>
      </ApiClientContext.Provider>
    </QueryClientProvider>
  );
}

export function useApiClient(): ApiClient {
  const client = useContext(ApiClientContext);
  if (!client) throw new Error("useApiClient must be used inside <ApiProvider>");
  return client;
}

export function useParkings() {
  const client = useApiClient();
  return useQuery({ queryKey: queryKeys.parkings, queryFn: () => client.getParkings() });
}

export function useParking(id: string) {
  const client = useApiClient();
  return useQuery({ queryKey: queryKeys.parking(id), queryFn: () => client.getParking(id) });
}

export function useDevices() {
  const client = useApiClient();
  return useQuery({
    queryKey: queryKeys.devices,
    queryFn: () => (client.getDevices ? client.getDevices() : Promise.resolve([])),
  });
}

export function useEvents(limit = 50) {
  const client = useApiClient();
  return useQuery({
    queryKey: queryKeys.events(limit),
    queryFn: () => (client.getEvents ? client.getEvents(limit) : Promise.resolve([])),
  });
}

/** Several parkings with their slots, e.g. a slot strip per list card. Refetched on parking.updated like the rest. */
export function useParkingDetails(ids: readonly string[]) {
  const client = useApiClient();
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: queryKeys.parking(id),
      queryFn: () => client.getParking(id),
    })),
  });
}

/** Always "connected" when the provider has no socket (tests, static previews). */
export function useRealtimeStatus(): RealtimeStatus {
  return useContext(RealtimeStatusContext);
}

/**
 * Joins the `parking:<id>` room so slot.updated for that parking arrives (the server sends it only
 * to the room). Rooms are lost on reconnect, so it joins again on every connect.
 */
export function useParkingRoom(parkingId: string | null) {
  const socket = useContext(SocketContext);
  useEffect(() => {
    if (!socket || !parkingId) return;
    const join = () => {
      socket.emit(SOCKET_CLIENT_EVENTS.subscribe, { parkingId });
    };
    join();
    socket.on("connect", join);
    return () => {
      socket.off("connect", join);
    };
  }, [socket, parkingId]);
}
