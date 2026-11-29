import { SOCKET_EVENTS } from "@smart-parking/shared";
import { QueryClient, QueryClientProvider, useQueries, useQuery } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { ApiClient } from "./client";
import type { RealtimeSocket } from "./realtime";

export const queryKeys = {
  parkings: ["parkings"] as const,
  parking: (id: string) => ["parkings", id] as const,
};

/** "disconnected" = the socket dropped, so what is on screen may be stale. */
export type RealtimeStatus = "connected" | "disconnected";

const ApiClientContext = createContext<ApiClient | null>(null);
const RealtimeStatusContext = createContext<RealtimeStatus>("connected");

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
    };
    const up = () => setStatus("connected");
    const down = () => setStatus("disconnected");
    socket.on(SOCKET_EVENTS.parkingUpdated, refresh);
    socket.on("connect", refresh);
    socket.on("connect", up);
    socket.on("disconnect", down);
    socket.on("connect_error", down);
    return () => {
      socket.off(SOCKET_EVENTS.parkingUpdated, refresh);
      socket.off("connect", refresh);
      socket.off("connect", up);
      socket.off("disconnect", down);
      socket.off("connect_error", down);
    };
  }, [socket, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <ApiClientContext.Provider value={client}>
        <RealtimeStatusContext.Provider value={status}>{children}</RealtimeStatusContext.Provider>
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
