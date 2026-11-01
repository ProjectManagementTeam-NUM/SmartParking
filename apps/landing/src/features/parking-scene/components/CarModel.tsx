import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { Group } from "three";
import { CAR_START_POSITION, SCENE_COLORS, SCENE_TIMING, WHEEL_POSITIONS } from "../data/demoParking";
import type { Vector3Tuple } from "../types/parking.types";
import { createParkingCurve } from "../utils/parkingPath";

type CarModelProps = {
  color?: string;
  isMoving?: boolean;
  path?: readonly Vector3Tuple[];
  initialPosition?: Vector3Tuple;
};

export function CarModel({ color = SCENE_COLORS.car, isMoving = false, path = [], initialPosition = CAR_START_POSITION }: CarModelProps) {
  const carRef = useRef<Group>(null);
  const progressRef = useRef(0);
  const curve = useMemo(() => path.length > 1 ? createParkingCurve(path) : null, [path]);

  useEffect(() => { progressRef.current = 0; }, [path]);

  useFrame((_, delta) => {
    if (!carRef.current || !curve || !isMoving) return;
    progressRef.current = Math.min(1, progressRef.current + delta * SCENE_TIMING.movementSpeed);
    const easedProgress = 1 - Math.pow(1 - progressRef.current, 3);
    const position = curve.getPoint(easedProgress);
    const tangent = curve.getTangent(Math.min(0.999, easedProgress + 0.002));
    carRef.current.position.copy(position);
    carRef.current.rotation.y = Math.atan2(tangent.x, tangent.z);
  });

  return (
    <group ref={carRef} position={initialPosition} scale={0.72}>
      <RoundedBox args={[1.32, 0.42, 2.6]} radius={0.2} smoothness={4} position={[0, 0.38, 0]}><meshStandardMaterial color={color} metalness={0.7} roughness={0.23} /></RoundedBox>
      <RoundedBox args={[1.08, 0.48, 1.25]} radius={0.22} smoothness={4} position={[0, 0.77, -0.08]}><meshStandardMaterial color={SCENE_COLORS.carWindow} metalness={0.55} roughness={0.15} /></RoundedBox>
      {WHEEL_POSITIONS.map((position, index) => <mesh key={index} position={position} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.22, 0.22, 0.14, 18]} /><meshStandardMaterial color={SCENE_COLORS.wheel} roughness={0.8} /></mesh>)}
      <mesh position={[0, 0.38, 1.315]}><boxGeometry args={[0.7, 0.1, 0.03]} /><meshStandardMaterial color={SCENE_COLORS.headlight} emissive={SCENE_COLORS.headlightGlow} emissiveIntensity={1.4} /></mesh>
    </group>
  );
}
