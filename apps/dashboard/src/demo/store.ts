import { ApiError, type ApiClient, type RealtimeSocket } from "@smart-parking/api-client";
import {
  computeAvailability,
  SOCKET_EVENTS,
  suggestSlot,
  type ParkingDetail,
  type Slot,
  type SlotState,
} from "@smart-parking/shared";

type Handler = (...args: unknown[]) => void;
export type ParkingId = "A" | "B";

export interface ActivityEvent {
  id: string;
  time: string;
  title: string;
  description: string;
  type: "gate" | "slot" | "device" | "system";
  severity: "info" | "success" | "warning" | "error";
}

export interface DemoState {
  parkings: Record<ParkingId, ParkingDetail>;
  selectedParkingId: ParkingId;
  gateMode: "AUTO" | "MANUAL";
  gatePosition: "OPEN" | "CLOSED";
  socketUp: boolean;
  apiDown: boolean;
  sensorsOffline: boolean;
  auto: boolean;
  events: ActivityEvent[];
  esp32: {
    online: boolean;
    ip: string;
    rssi: number;
    uptime: string;
    lastHeartbeat: string;
    sensors: { label: string; pin: string; distanceCm: number; state: string }[];
    servo: { pin: number; angle: number };
  };
}

const LATENCY_MS = 200;
const LIVE_COUNT: Record<ParkingId, number> = { A: 2, B: 1 };

function formatTime(date: Date = new Date()) {
  return date.toTimeString().slice(0, 8);
}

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
    gate: { parkingId: id, position: "CLOSED", lastDecision: "OPENED", lastDecisionAt: now() },
  };
}

const initialEvents: ActivityEvent[] = [
  {
    id: "evt-1",
    time: formatTime(new Date(Date.now() - 1000 * 60 * 3)),
    title: "ESP32 сүлжээнд холбогдлоо",
    description: "IP: 192.168.1.45, Wi-Fi RSSI: -62 dBm",
    type: "device",
    severity: "success",
  },
  {
    id: "evt-2",
    time: formatTime(new Date(Date.now() - 1000 * 60 * 2)),
    title: "Орох хаалт автоматаар нээгдэв",
    description: "Сул байртай тул машин нэвтрүүлсэн (Slot A2)",
    type: "gate",
    severity: "info",
  },
  {
    id: "evt-3",
    time: formatTime(new Date(Date.now() - 1000 * 45)),
    title: "A1 байр эзэлсэн",
    description: "Бодит хэт авианы мэдрэгч (HC-SR04) зай: 18 см",
    type: "slot",
    severity: "info",
  },
];

function createInitialState(): DemoState {
  return {
    parkings: {
      A: makeParking("A", "Зогсоол A (Сүхбаатарын талбай)", "Сүхбаатарын талбай, төв байр", 47.9186, 106.9177, [
        "OCCUPIED",
        "FREE",
        "FREE",
        "OCCUPIED",
        "FREE",
        "FREE",
      ]),
      B: makeParking("B", "Зогсоол B (Энхтайваны өргөн чөлөө)", "Энхтайваны өргөн чөлөө 45", 47.9135, 106.9156, [
        "FREE",
        "OCCUPIED",
        "OCCUPIED",
        "OCCUPIED",
        "OCCUPIED",
        "OCCUPIED",
      ]),
    },
    selectedParkingId: "A",
    gateMode: "AUTO",
    gatePosition: "CLOSED",
    socketUp: true,
    apiDown: false,
    sensorsOffline: false,
    auto: false,
    events: initialEvents,
    esp32: {
      online: true,
      ip: "192.168.1.45",
      rssi: -62,
      uptime: "4 цаг 18 мин",
      lastHeartbeat: "2 сек өмнө",
      sensors: [
        { label: "A1 Хэт авиан", pin: "Echo:14 / Trig:12", distanceCm: 18, state: "Эзэлсэн" },
        { label: "A2 Хэт авиан", pin: "Echo:26 / Trig:27", distanceCm: 145, state: "Сул" },
      ],
      servo: { pin: 13, angle: 0 },
    },
  };
}

let state = createInitialState();
const socketHandlers = new Map<string, Set<Handler>>();
const stateListeners = new Set<() => void>();

function notify() {
  stateListeners.forEach((fn) => fn());
}

function emit(event: string, ...args: unknown[]) {
  socketHandlers.get(event)?.forEach((handler) => handler(...args));
}

function addEvent(event: Omit<ActivityEvent, "id" | "time">) {
  const newEvt: ActivityEvent = {
    ...event,
    id: `evt-${Date.now()}`,
    time: formatTime(),
  };
  state = {
    ...state,
    events: [newEvt, ...state.events.slice(0, 19)],
  };
}

export function subscribe(listener: () => void) {
  stateListeners.add(listener);
  return () => stateListeners.delete(listener);
}

export function getState(): DemoState {
  return state;
}

export function setSelectedParking(id: ParkingId) {
  state = { ...state, selectedParkingId: id };
  notify();
}

export function setGateMode(mode: "AUTO" | "MANUAL") {
  state = { ...state, gateMode: mode };
  addEvent({
    title: `Хаалтын горим: ${mode === "AUTO" ? "Автомат" : "Гараар удирдах"}`,
    description: `Оператор горимыг ${mode} болгож өөрчлөв`,
    type: "gate",
    severity: "warning",
  });
  notify();
}

export function manualGateControl(action: "OPEN" | "CLOSE") {
  const isOpening = action === "OPEN";
  const id = state.selectedParkingId;
  const parking = state.parkings[id];

  state = {
    ...state,
    gatePosition: isOpening ? "OPEN" : "CLOSED",
    esp32: {
      ...state.esp32,
      servo: { ...state.esp32.servo, angle: isOpening ? 90 : 0 },
    },
    parkings: {
      ...state.parkings,
      [id]: {
        ...parking,
        gate: parking.gate
          ? {
              ...parking.gate,
              position: isOpening ? "OPEN" : "CLOSED",
              lastDecision: "OPENED",
              lastDecisionAt: now(),
            }
          : null,
      },
    },
  };

  addEvent({
    title: isOpening ? "Оператор хаалтыг гараар нээлээ" : "Оператор хаалтыг гараар хаалаа",
    description: `Орох хаалтын төлөв: ${isOpening ? "НЭЭЛТТЭЙ (90°)" : "ХААЛТТАЙ (0°)"}`,
    type: "gate",
    severity: isOpening ? "success" : "info",
  });

  notify();
  if (state.socketUp) {
    emit(SOCKET_EVENTS.parkingUpdated, { id, ...state.parkings[id] });
  }
}

export function toggleSlotState(id: ParkingId, slotId: string) {
  const parking = state.parkings[id];
  const targetSlot = parking.slots.find((s) => s.id === slotId);
  if (!targetSlot) return;

  const nextState: SlotState =
    targetSlot.state === "FREE" ? "OCCUPIED" : targetSlot.state === "OCCUPIED" ? "UNKNOWN" : "FREE";

  const nextSlots = parking.slots.map((s) =>
    s.id === slotId ? { ...s, state: nextState, updatedAt: now() } : s,
  );

  const availability = computeAvailability(nextSlots);
  state = {
    ...state,
    parkings: {
      ...state.parkings,
      [id]: {
        ...parking,
        ...availability,
        slots: nextSlots,
      },
    },
  };

  addEvent({
    title: `Байр ${slotId} төлөв өөрчлөгдлөө`,
    description: `Шинэ төлөв: ${nextState === "FREE" ? "Сул" : nextState === "OCCUPIED" ? "Эзэлсэн" : "Тодорхойгүй"}`,
    type: "slot",
    severity: nextState === "FREE" ? "success" : "info",
  });

  notify();
}

export function carArrives(id: ParkingId) {
  const parking = state.parkings[id];
  const allowed = parking.status === "AVAILABLE";

  state = {
    ...state,
    gatePosition: allowed ? "OPEN" : "CLOSED",
    esp32: {
      ...state.esp32,
      servo: { ...state.esp32.servo, angle: allowed ? 90 : 0 },
    },
    parkings: {
      ...state.parkings,
      [id]: {
        ...parking,
        gate: parking.gate
          ? {
              ...parking.gate,
              position: allowed ? "OPEN" : "CLOSED",
              lastDecision: allowed ? "OPENED" : "DENIED",
              lastDecisionAt: now(),
            }
          : null,
      },
    },
  };

  addEvent({
    title: allowed ? "Машин ирж, хаалт нээгдлээ" : "Зогсоол дүүрсэн тул хаалт нээгдсэнгүй",
    description: allowed
      ? "Сул байртай тул нэвтрүүлсэн. Машин сул зайд байршина."
      : "0 сул байр үлдсэн тул систем нэвтрэхээс татгалзлаа.",
    type: "gate",
    severity: allowed ? "success" : "error",
  });

  notify();

  if (allowed) {
    const slotId = suggestSlot(parking.slots);
    if (slotId) {
      setTimeout(() => {
        toggleSlotState(id, slotId);
        // Auto close barrier after 3s
        setTimeout(() => {
          state = {
            ...state,
            gatePosition: "CLOSED",
            esp32: { ...state.esp32, servo: { ...state.esp32.servo, angle: 0 } },
          };
          notify();
        }, 2000);
      }, 1200);
    }
  }
}

export function carLeaves(id: ParkingId) {
  const parking = state.parkings[id];
  const occupied = parking.slots.find((s) => s.state === "OCCUPIED");
  if (!occupied) return;

  toggleSlotState(id, occupied.id);
  addEvent({
    title: `Машин гарлаа: Байр ${occupied.label}`,
    description: `Байр ${occupied.label} чөлөөлөгдөж Сул боллоо`,
    type: "slot",
    severity: "success",
  });
}

export function fillParking(id: ParkingId) {
  const parking = state.parkings[id];
  const nextSlots = parking.slots.map((s) => ({ ...s, state: "OCCUPIED" as SlotState, updatedAt: now() }));
  const availability = computeAvailability(nextSlots);

  state = {
    ...state,
    parkings: {
      ...state.parkings,
      [id]: {
        ...parking,
        ...availability,
        slots: nextSlots,
      },
    },
  };

  addEvent({
    title: `Анхааруулга: ${parking.name} бүрэн дүүрлээ`,
    description: "0/6 сул байр үлдсэн. Орох хаалт автоматаар татгалзана.",
    type: "system",
    severity: "error",
  });

  notify();
}

export function toggleSensorsOffline() {
  const offline = !state.sensorsOffline;
  state = {
    ...state,
    sensorsOffline: offline,
    esp32: {
      ...state.esp32,
      online: !offline,
      lastHeartbeat: offline ? "> 15 сек (Тасарсан)" : "1 сек өмнө",
    },
  };

  // Set LIVE slots to UNKNOWN or restore
  const id = state.selectedParkingId;
  const parking = state.parkings[id];
  const nextSlots = parking.slots.map((s) => {
    if (s.source === "LIVE") {
      return { ...s, state: offline ? ("UNKNOWN" as SlotState) : ("FREE" as SlotState) };
    }
    return s;
  });

  state = {
    ...state,
    parkings: {
      ...state.parkings,
      [id]: {
        ...parking,
        ...computeAvailability(nextSlots),
        slots: nextSlots,
      },
    },
  };

  addEvent({
    title: offline ? "ESP32 мэдрэгчийн холболт тасарлаа (>15 сек)" : "ESP32 төхөөрөмж дахин холбогдлоо",
    description: offline
      ? "Бодит мэдрэгчтэй A1, A2 байрууд 'Тодорхойгүй' төлөвт шилжлээ"
      : "Сүлжээ хэвийн болж, телеметр ирж байна",
    type: "device",
    severity: offline ? "error" : "success",
  });

  notify();
}

export function resetState() {
  state = createInitialState();
  notify();
}

export const demoClient: ApiClient = {
  getParkings: () => Promise.resolve(Object.values(state.parkings)),
  getParking: (id) => {
    const p = state.parkings[id as ParkingId];
    if (!p) return Promise.reject(new ApiError(404, "Not found"));
    return Promise.resolve(p);
  },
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
  emit() {
    return this;
  },
} as unknown as RealtimeSocket;
