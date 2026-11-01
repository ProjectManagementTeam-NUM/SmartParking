import { Line, OrbitControls, RoundedBox } from "@react-three/drei";
import { useMemo } from "react";
import { PARKING_COLUMNS, SCENE_COLORS } from "../data/demoParking";
import type { ParkingAnimationStage, SceneParkingSlot, Vector3Tuple } from "../types/parking.types";
import { calculateParkingPath } from "../utils/parkingPath";
import { CarModel } from "./CarModel";
import { ParkingSpace } from "./ParkingSpace";
import { SceneLighting } from "./SceneLighting";

type ParkingLotProps = { slots: readonly SceneParkingSlot[]; selectedSlotId: string | null; stage: ParkingAnimationStage; onToggleSlot: (slotId: string) => void };

export function ParkingLot({ slots, selectedSlotId, stage, onToggleSlot }: ParkingLotProps) {
  const selectedSlot = slots.find((slot) => slot.id === selectedSlotId);
  const path = useMemo(() => selectedSlot ? calculateParkingPath(selectedSlot.position) : [] satisfies Vector3Tuple[], [selectedSlot]);
  const isMoving = stage === "driving" || stage === "parked";

  return (
    <>
      <color attach="background" args={[SCENE_COLORS.background]} /><fog attach="fog" args={[SCENE_COLORS.background, 12, 23]} /><SceneLighting />
      <RoundedBox args={[10.8, 0.24, 9.2]} radius={0.28} smoothness={3} position={[0, -0.14, 0]} receiveShadow><meshStandardMaterial color={SCENE_COLORS.lot} roughness={0.78} metalness={0.05} /></RoundedBox>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.1, 9]} /><meshStandardMaterial color={SCENE_COLORS.lane} roughness={1} /></mesh>
      {PARKING_COLUMNS.map((xPosition) => <group key={xPosition}>{[-2.65, 2.65].map((zPosition) => <mesh key={zPosition} position={[xPosition, 0.019, zPosition]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2.05, 3.25]} /><meshStandardMaterial color={SCENE_COLORS.parkingSurface} roughness={0.9} /></mesh>)}</group>)}
      {slots.map((slot) => <ParkingSpace key={slot.id} slot={slot} isRecommended={slot.id === selectedSlotId} onToggle={onToggleSlot} />)}
      {path.length > 0 && stage !== "idle" && <Line points={path.map(([x, , z]) => [x, 0.055, z])} color={SCENE_COLORS.recommended} lineWidth={2.6} dashed dashSize={0.2} gapSize={0.13} transparent opacity={0.9} />}
      <CarModel isMoving={isMoving} path={path} />
      <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={0.76} maxPolarAngle={1.05} minAzimuthAngle={-0.28} maxAzimuthAngle={0.28} />
    </>
  );
}
