import { useCallback, useEffect, useReducer, useRef } from "react";
import { INITIAL_SCENE_SLOTS, SCENE_TIMING } from "../data/demoParking";
import type { ParkingAnimationState } from "../types/parking.types";
import { findAvailableSlot } from "../utils/parkingPath";

type ParkingAnimationAction =
  | { type: "search" }
  | { type: "recommend"; slotId: string }
  | { type: "drive" }
  | { type: "park" }
  | { type: "toggle-slot"; slotId: string }
  | { type: "reset" };

export const INITIAL_ANIMATION_STATE: ParkingAnimationState = {
  slots: INITIAL_SCENE_SLOTS,
  stage: "idle",
  selectedSlotId: null,
};

export function parkingAnimationReducer(state: ParkingAnimationState, action: ParkingAnimationAction): ParkingAnimationState {
  if (action.type === "reset") return INITIAL_ANIMATION_STATE;
  if (action.type === "search") return { ...state, stage: "scanning", selectedSlotId: null };
  if (action.type === "recommend") return { ...state, selectedSlotId: action.slotId };
  if (action.type === "drive") return { ...state, stage: "driving" };
  if (action.type === "park") return { ...state, stage: "parked" };
  if (state.stage === "scanning" || state.stage === "driving" || state.selectedSlotId === action.slotId) return state;

  return {
    ...state,
    slots: state.slots.map((slot) => slot.id === action.slotId
      ? { ...slot, status: slot.status === "occupied" ? "available" : "occupied" }
      : slot),
  };
}

export function useParkingAnimation(prefersReducedMotion: boolean) {
  const [state, dispatch] = useReducer(parkingAnimationReducer, INITIAL_ANIMATION_STATE);
  const timers = useRef<number[]>([]);
  const stateRef = useRef(state);

  useEffect(() => { stateRef.current = state; }, [state]);

  const clearTimers = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  }, []);

  const findParking = useCallback(() => {
    const current = stateRef.current;
    if (current.stage === "scanning" || current.stage === "driving") return;
    const availableSlot = findAvailableSlot(current.slots);
    if (!availableSlot) return;

    clearTimers();
    dispatch({ type: "search" });
    timers.current.push(window.setTimeout(() => dispatch({ type: "recommend", slotId: availableSlot.id }), SCENE_TIMING.recommendationDelay));
    timers.current.push(window.setTimeout(() => dispatch({ type: "drive" }), SCENE_TIMING.drivingDelay));
    timers.current.push(window.setTimeout(() => dispatch({ type: "park" }), SCENE_TIMING.completionDelay));
  }, [clearTimers]);

  const resetParkingDemo = useCallback(() => { clearTimers(); dispatch({ type: "reset" }); }, [clearTimers]);

  useEffect(() => {
    if (!prefersReducedMotion) timers.current.push(window.setTimeout(findParking, SCENE_TIMING.autoStartDelay));
    return clearTimers;
  }, [clearTimers, findParking, prefersReducedMotion]);

  const availableCount = state.slots.filter((slot) => slot.status === "available").length;
  return {
    ...state,
    availableCount,
    isAnimationPlaying: state.stage === "scanning" || state.stage === "driving",
    findParking,
    resetParkingDemo,
    toggleSlot: (slotId: string) => dispatch({ type: "toggle-slot", slotId }),
  };
}
