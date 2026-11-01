import * as THREE from "three";
import { CAR_START_POSITION, PREFERRED_SLOT_ID } from "../data/demoParking";
import type { SceneParkingSlot, Vector3Tuple } from "../types/parking.types";

export function findAvailableSlot(slots: readonly SceneParkingSlot[]) {
  const availableSlots = slots.filter((slot) => slot.status === "available");
  return availableSlots.find((slot) => slot.id === PREFERRED_SLOT_ID) ?? availableSlots[0] ?? null;
}

export function calculateParkingPath(targetPosition: Vector3Tuple): Vector3Tuple[] {
  const parkingSide = targetPosition[2] < 0 ? -1 : 1;
  return [
    CAR_START_POSITION,
    [0, CAR_START_POSITION[1], 0],
    [targetPosition[0], CAR_START_POSITION[1], parkingSide * 0.6],
    [targetPosition[0], CAR_START_POSITION[1], targetPosition[2]],
  ];
}

export function createParkingCurve(path: readonly Vector3Tuple[]) {
  return new THREE.CatmullRomCurve3(path.map((point) => new THREE.Vector3(...point)));
}
