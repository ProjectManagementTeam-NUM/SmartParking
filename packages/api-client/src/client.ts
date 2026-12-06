import {
  Device,
  EventRecord,
  ParkingDetail,
  ParkingSummary,
  Slot,
  type SlotState,
} from "@smart-parking/shared";
import { z } from "zod";

export class ApiError extends Error {
  /** HTTP status, or 0 when the request never reached the server. */
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export interface ApiClient {
  getParkings(): Promise<ParkingSummary[]>;
  getParking(id: string): Promise<ParkingDetail>;
  getDevices?(): Promise<Device[]>;
  getEvents?(limit?: number): Promise<EventRecord[]>;
  overrideSlot?(id: string, state: SlotState): Promise<Slot>;
}

export interface ApiClientOptions {
  /** "" (default) = same origin, which is what the Vite proxy and Caddy expect. */
  baseUrl?: string;
  fetchFn?: typeof fetch;
  operatorToken?: string;
}

export function createApiClient({
  baseUrl = "",
  fetchFn = globalThis.fetch.bind(globalThis),
  operatorToken,
}: ApiClientOptions = {}): ApiClient {
  async function request<T>(
    path: string,
    schema: z.ZodType<T>,
    init?: RequestInit & { auth?: boolean },
  ): Promise<T> {
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(init?.auth && operatorToken ? { Authorization: `Bearer ${operatorToken}` } : {}),
    };

    let response: Response;
    try {
      response = await fetchFn(`${baseUrl}${path}`, {
        ...init,
        headers: { ...headers, ...(init?.headers as Record<string, string> | undefined) },
      });
    } catch (error) {
      throw new ApiError(0, `Network error: ${(error as Error).message}`);
    }
    if (!response.ok) throw new ApiError(response.status, `Request failed: ${response.status}`);

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new ApiError(response.status, "Invalid JSON response");
    }

    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new ApiError(response.status, "Unexpected response shape");
    return parsed.data;
  }

  return {
    getParkings: () => request("/api/parkings", z.array(ParkingSummary)),
    getParking: (id) => request(`/api/parkings/${encodeURIComponent(id)}`, ParkingDetail),
    getDevices: () => request("/api/devices", z.array(Device)),
    getEvents: (limit = 50) =>
      request(`/api/events?limit=${encodeURIComponent(String(limit))}`, z.array(EventRecord), {
        auth: true,
      }),
    overrideSlot: (id, state) =>
      request(`/api/slots/${encodeURIComponent(id)}`, Slot, {
        method: "PATCH",
        body: JSON.stringify({ state }),
        auth: true,
      }),
  };
}
