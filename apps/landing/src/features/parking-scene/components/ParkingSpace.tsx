import { useCursor } from "@react-three/drei";
import { useState } from "react";
import { SCENE_COLORS } from "../data/demoParking";
import type { SceneParkingSlot } from "../types/parking.types";
import { CarModel } from "./CarModel";

type ParkingSpaceProps = { slot: SceneParkingSlot; isRecommended: boolean; onToggle: (slotId: string) => void };

export function ParkingSpace({ slot, isRecommended, onToggle }: ParkingSpaceProps) {
  const [isHovered, setIsHovered] = useState(false);
  useCursor(isHovered);
  const color = isRecommended ? SCENE_COLORS.recommended : SCENE_COLORS[slot.status];
  const parkedCarColor = Number(slot.id.slice(1)) % 2 ? SCENE_COLORS.parkedCarPrimary : SCENE_COLORS.parkedCarSecondary;

  return (
    <group>
      <mesh position={[slot.position[0], 0.04, slot.position[2]]} rotation={[-Math.PI / 2, 0, 0]}
        onClick={(event) => { event.stopPropagation(); onToggle(slot.id); }}
        onPointerOver={(event) => { event.stopPropagation(); setIsHovered(true); }} onPointerOut={() => setIsHovered(false)}>
        <planeGeometry args={[1.86, 3.05]} />
        <meshStandardMaterial color={color} transparent opacity={isRecommended ? 0.24 : 0.08} emissive={color} emissiveIntensity={isRecommended ? 2.4 : 0.5} />
      </mesh>
      {slot.status === "available" && <mesh position={[slot.position[0], 0.065, slot.position[2]]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.25, 0.34, 32]} /><meshBasicMaterial color={color} transparent opacity={0.86} /></mesh>}
      {slot.status === "occupied" && <group position={[slot.position[0], 0.31, slot.position[2]]} rotation={[0, slot.position[2] < 0 ? 0 : Math.PI, 0]}><CarModel color={parkedCarColor} initialPosition={[0, 0, 0]} /></group>}
    </group>
  );
}
