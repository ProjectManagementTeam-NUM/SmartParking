import { Canvas } from "@react-three/fiber";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { useParkingAnimation } from "../hooks/useParkingAnimation";
import { ParkingLot } from "./ParkingLot";
import { ParkingSceneControls } from "./ParkingSceneControls";
import { ParkingSceneStatus } from "./ParkingSceneStatus";

export default function ParkingScene() {
  const prefersReducedMotion = useReducedMotion();
  const animation = useParkingAnimation(prefersReducedMotion);

  return (
    <div className="parking-scene">
      <div className="scene-toolbar">
        <span className="demo-label"><span />Интерактив загвар · Туршилтын мэдээлэл</span>
        <div className="scene-counts" aria-live="polite"><span><i className="dot dot--free" />Сул <b>{animation.availableCount}</b></span><span><i className="dot dot--occupied" />Эзэлсэн <b>{animation.slots.length - animation.availableCount}</b></span></div>
      </div>
      <div className="canvas-wrap" aria-label="Интерактив гурван хэмжээст зогсоолын загвар">
        <Canvas shadows dpr={[1, 1.5]} camera={{ position: [8.8, 8.4, 10.7], fov: 37 }} gl={{ antialias: true, powerPreference: "high-performance" }}>
          <ParkingLot slots={animation.slots} selectedSlotId={animation.selectedSlotId} stage={animation.stage} onToggleSlot={animation.toggleSlot} />
        </Canvas>
        <ParkingSceneStatus stage={animation.stage} /><div className="scene-hint">Зогсоол дээр дарж төлөвийг солино</div>
      </div>
      <ParkingSceneControls isAnimationPlaying={animation.isAnimationPlaying} hasAvailableSlot={animation.availableCount > 0} onFindParking={animation.findParking} onReset={animation.resetParkingDemo} />
    </div>
  );
}
