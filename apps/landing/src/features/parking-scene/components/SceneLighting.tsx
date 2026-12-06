import { ContactShadows, Environment } from "@react-three/drei";
import { SCENE_COLORS } from "../data/demoParking";

export function SceneLighting() {
  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight castShadow position={[5, 9, 6]} intensity={2.3} color={SCENE_COLORS.directionalLight} shadow-mapSize={[1024, 1024]} />
      <pointLight position={[-6, 3, -2]} intensity={16} distance={11} color={SCENE_COLORS.available} />
      <pointLight position={[6, 2, 4]} intensity={13} distance={10} color={SCENE_COLORS.recommended} />
      <ContactShadows position={[0, 0.02, 0]} opacity={0.4} scale={14} blur={2.4} far={5} />
      <Environment preset="city" />
    </>
  );
}
