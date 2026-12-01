import { ApiError, type ApiClient, type RealtimeSocket } from "@smart-parking/api-client";
import {
  computeAvailability,
  SOCKET_EVENTS,
  suggestSlot,
  type ParkingDetail,
  type Slot,
  type SlotState,
} from "@smart-parking/shared";

/**
 * Demo mode: an in-memory stand-in for the API, the Socket.IO server, the ESP32s and the simulator,
 * so the driver app can be tested with no backend or firmware. Open the app with `?demo`.
 */

type Handler = (...args: unknown[]) => void;
type ParkingId = "A" | "B";

export interface DemoState {
  parkings: Record<ParkingId, ParkingDetail>;
  socketUp: boolean;
  apiDown: boolean;
  sensorsOffline: boolean;
  auto: boolean;
}

const LATENCY_MS = 250;
const AUTO_EVERY_MS = 5000;
// Same layout as the seed: A1–A2 and B1 have a real HC-SR04, the rest are simulated.
const LIVE_COUNT: Record<ParkingId, number> = { A: 2, B: 1 };

function now() {
  return new Date().toISOString();
}

function makeParking(
  id: ParkingId,
  name: string,
  address: string,
  lat: number,
  lng: number,
  states: SlotState[],
): ParkingDetail {
  const slots: Slot[] = states.map((state, index) => ({
    id: `${id}${index + 1}`,
    parkingId: id,
    label: `${id}${index + 1}`,
    state,
    source: index < LIVE_COUNT[id] ? "LIVE" : "SIMULATED",
    deviceId: index < LIVE_COUNT[id] ? `esp32-${id.toLowerCase()}` : "simulator",
    updatedAt: now(),
  }));
  return {
    id,
    name,
    address,
    lat,
    lng,
    ...computeAvailability(slots),
    slots,
    gate: { parkingId: id, position: "CLOSED", lastDecision: null, lastDecisionAt: null },
  };
}

function initialState(): DemoState {
  return {
    parkings: {
      A: makeParking("A", "Зогсоол A", "Сүхбаатарын талбай", 47.9186, 106.9177, [
        "OCCUPIED",
        "FREE",
        "FREE",
        "OCCUPIED",
        "FREE",
        "FREE",
      ]),
      // The "2-car scenario" starts here: B has a single free slot left.
      B: makeParking("B", "Зогсоол B", "Энхтайваны өргөн чөлөө", 47.9135, 106.9156, [
        "FREE",
        "OCCUPIED",
        "OCCUPIED",
        "OCCUPIED",
        "OCCUPIED",
        "OCCUPIED",
      ]),
    },
    socketUp: true,
    apiDown: false,
    sensorsOffline: false,
    auto: true,
  };
}

let state = initialState();
/** Real states of LIVE slots while their sensors are "offline" (shown as UNKNOWN). */
let hiddenLiveStates = new Map<string, SlotState>();
const socketHandlers = new Map<string, Set<Handler>>();
const stateListeners = new Set<() => void>();

function notifyPanel() {
  stateListeners.forEach((listener) => listener());
}

function emit(event: string, ...args: unknown[]) {
  socketHandlers.get(event)?.forEach((handler) => handler(...args));
}

/** Replace one parking (immutably) and push parking.updated, like the API does after an ingest. */
function updateParking(id: ParkingId, change: (parking: ParkingDetail) => ParkingDetail) {
  const next = change(state.parkings[id]);
  const withCounts = { ...next, ...computeAvailability(next.slots) };
  state = { ...state, parkings: { ...state.parkings, [id]: withCounts } };
  notifyPanel();
  // While the socket is "down" the app gets no push, so its numbers go stale (that is the point).
  if (state.socketUp) {
    emit(SOCKET_EVENTS.parkingUpdated, {
      id,
      freeCount: withCounts.freeCount,
      status: withCounts.status,
    });
  }
}

function setSlot(id: ParkingId, slotId: string, slotState: SlotState) {
  updateParking(id, (parking) => ({
    ...parking,
    slots: parking.slots.map((slot) =>
      slot.id === slotId ? { ...slot, state: slotState, updatedAt: now() } : slot,
    ),
  }));
}

function delay<T>(make: () => T): Promise<T> {
  return new Promise((resolve, reject) =>
    setTimeout(() => {
      if (state.apiDown) reject(new ApiError(0, "Network error: demo API is down"));
      else {
        try {
          resolve(make());
        } catch (error) {
          reject(error);
        }
      }
    }, LATENCY_MS),
  );
}

const summary = ({ slots: _slots, gate: _gate, ...rest }: ParkingDetail) => rest;

export const demoClient: ApiClient = {
  getParkings: () => delay(() => Object.values(state.parkings).map(summary)),
  getParking: (id) =>
    delay(() => {
      const parking = state.parkings[id as ParkingId];
      if (!parking) throw new ApiError(404, "Request failed: 404");
      return parking;
    }),
};

export const demoSocket = {
  on(event: string, handler: Handler) {
    if (!socketHandlers.has(event)) socketHandlers.set(event, new Set());
    socketHandlers.get(event)!.add(handler);
    return this;
  },
  off(event: string, handler: Handler) {
    socketHandlers.get(event)?.delete(handler);
    return this;
  },
  /** Room subscriptions: every demo client sees every parking, so nothing to do. */
  emit() {
    return this;
  },
} as unknown as RealtimeSocket;

// ---- Controls used by the demo panel ----

export function subscribe(listener: () => void) {
  stateListeners.add(listener);
  return () => stateListeners.delete(listener);
}

export function getState(): DemoState {
  return state;
}

/** A car at the entrance: the gate lets it in only if the parking is AVAILABLE, then it takes the suggested slot. */
export function carArrives(id: ParkingId) {
  const parking = state.parkings[id];
  const allowed = parking.status === "AVAILABLE";
  updateParking(id, (p) => ({
    ...p,
    gate: p.gate && {
      ...p.gate,
      lastDecision: allowed ? "OPENED" : "DENIED",
      lastDecisionAt: now(),
    },
  }));
  if (!allowed) return;
  const slotId = suggestSlot(parking.slots);
  if (slotId) setTimeout(() => setSlot(id, slotId, "OCCUPIED"), 1500);
}

export function carLeaves(id: ParkingId) {
  const occupied = state.parkings[id].slots.filter((slot) => slot.state === "OCCUPIED");
  const slot = occupied[Math.floor(Math.random() * occupied.length)];
  if (slot) setSlot(id, slot.id, "FREE");
}

export function fill(id: ParkingId) {
  updateParking(id, (p) => ({
    ...p,
    slots: p.slots.map((slot) =>
      slot.state === "UNKNOWN" ? slot : { ...slot, state: "OCCUPIED", updatedAt: now() },
    ),
  }));
}

export function setSocketUp(up: boolean) {
  state = { ...state, socketUp: up };
  notifyPanel();
  emit(up ? "connect" : "disconnect");
}

export function setApiDown(down: boolean) {
  state = { ...state, apiDown: down };
  notifyPanel();
}

/** ESP32s silent for > 15 s: the API marks their LIVE slots UNKNOWN; they come back when it reports again. */
export function setSensorsOffline(offline: boolean) {
  state = { ...state, sensorsOffline: offline };
  for (const id of ["A", "B"] as const) {
    updateParking(id, (p) => ({
      ...p,
      slots: p.slots.map((slot) => {
        if (slot.source !== "LIVE") return slot;
        if (offline) {
          hiddenLiveStates.set(slot.id, slot.state);
          return { ...slot, state: "UNKNOWN", updatedAt: now() };
        }
        return { ...slot, state: hiddenLiveStates.get(slot.id) ?? "FREE", updatedAt: now() };
      }),
    }));
  }
  if (!offline) hiddenLiveStates = new Map();
}

export function setAuto(auto: boolean) {
  state = { ...state, auto };
  notifyPanel();
}

export function reset() {
  const { socketUp } = state;
  state = initialState();
  hiddenLiveStates = new Map();
  notifyPanel();
  if (!socketUp) emit("connect");
  for (const id of ["A", "B"] as const) updateParking(id, (p) => p);
}

/** The simulator: now and then a simulated slot changes, so the list visibly updates in real time. */
export function startAutoTraffic(): () => void {
  const timer = setInterval(() => {
    if (!state.auto) return;
    const id: ParkingId = Math.random() < 0.5 ? "A" : "B";
    const candidates = state.parkings[id].slots.filter(
      (slot) => slot.source === "SIMULATED" && slot.state !== "UNKNOWN",
    );
    const slot = candidates[Math.floor(Math.random() * candidates.length)];
    if (slot) setSlot(id, slot.id, slot.state === "FREE" ? "OCCUPIED" : "FREE");
  }, AUTO_EVERY_MS);
  return () => clearInterval(timer);
}
