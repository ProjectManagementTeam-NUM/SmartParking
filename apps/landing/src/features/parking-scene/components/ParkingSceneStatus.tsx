import { Sparkles } from "lucide-react";
import { STAGE_LABELS } from "../data/demoParking";
import type { ParkingAnimationStage } from "../types/parking.types";

type ParkingSceneStatusProps = { stage: ParkingAnimationStage };

export function ParkingSceneStatus({ stage }: ParkingSceneStatusProps) {
  return (
    <div className={`scene-status scene-status--${stage === "parked" ? "success" : "active"}`} aria-live="polite">
      {stage === "parked" ? <Sparkles /> : <span className="status-pulse" />}
      <div><small>Ухаалаг чиглүүлэлт</small><strong>{STAGE_LABELS[stage]}</strong></div>
    </div>
  );
}
