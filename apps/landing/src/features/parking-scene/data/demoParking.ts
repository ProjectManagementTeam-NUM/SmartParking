import type { ParkingAnimationStage, SceneParkingSlot, Vector3Tuple } from "../types/parking.types";

export const INITIAL_SCENE_SLOTS: readonly SceneParkingSlot[] = [
  { id: "P1", position: [-3.6, 0, -2.65], status: "occupied" },
  { id: "P2", position: [-1.25, 0, -2.65], status: "available" },
  { id: "P3", position: [1.25, 0, -2.65], status: "occupied" },
  { id: "P4", position: [3.6, 0, -2.65], status: "available" },
  { id: "P5", position: [-3.6, 0, 2.65], status: "available" },
  { id: "P6", position: [-1.25, 0, 2.65], status: "occupied" },
  { id: "P7", position: [1.25, 0, 2.65], status: "available" },
  { id: "P8", position: [3.6, 0, 2.65], status: "occupied" },
];

export const PREFERRED_SLOT_ID = "P7";
export const CAR_START_POSITION: Vector3Tuple = [0, 0.31, 5.8];
export const PARKING_COLUMNS = [-3.6, -1.25, 1.25, 3.6] as const;
export const WHEEL_POSITIONS: readonly Vector3Tuple[] = [
  [-0.67, 0, -0.73], [0.67, 0, -0.73], [-0.67, 0, 0.73], [0.67, 0, 0.73],
];

export const SCENE_TIMING = {
  autoStartDelay: 1200,
  recommendationDelay: 700,
  drivingDelay: 1250,
  completionDelay: 6600,
  movementSpeed: 0.17,
} as const;

export const SCENE_COLORS = {
  background: "#111720",
  lot: "#1b2431",
  lane: "#263342",
  parkingSurface: "#202b39",
  available: "#55d6be",
  occupied: "#ff756c",
  recommended: "#61c8f3",
  car: "#61c8f3",
  carWindow: "#1b2e3e",
  wheel: "#080a0e",
  headlight: "#f7f9fc",
  headlightGlow: "#d6f5ff",
  directionalLight: "#d6f4ff",
  parkedCarPrimary: "#59677a",
  parkedCarSecondary: "#895f63",
} as const;

export const STAGE_LABELS: Record<ParkingAnimationStage, string> = {
  idle: "Бэлэн",
  scanning: "Хайж байна",
  driving: "Зорчиж байна",
  parked: "Сул зогсоол олдлоо!",
};
