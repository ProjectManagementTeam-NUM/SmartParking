export type Vector3Tuple = [number, number, number];
export type ParkingAnimationStage = "idle" | "scanning" | "driving" | "parked";
export type SceneSlotStatus = "available" | "occupied";

export type SceneParkingSlot = {
  id: string;
  position: Vector3Tuple;
  status: SceneSlotStatus;
};

export type ParkingAnimationState = {
  slots: readonly SceneParkingSlot[];
  stage: ParkingAnimationStage;
  selectedSlotId: string | null;
};
