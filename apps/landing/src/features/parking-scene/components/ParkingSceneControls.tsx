import { RefreshCw, Search } from "lucide-react";
import { Button } from "../../../components/ui/Button";

type ParkingSceneControlsProps = {
  isAnimationPlaying: boolean;
  hasAvailableSlot: boolean;
  onFindParking: () => void;
  onReset: () => void;
};

export function ParkingSceneControls({ isAnimationPlaying, hasAvailableSlot, onFindParking, onReset }: ParkingSceneControlsProps) {
  return (
    <div className="scene-actions">
      <Button variant="primary" type="button" onClick={onFindParking} disabled={isAnimationPlaying || !hasAvailableSlot}><Search />Сул зогсоол хайх</Button>
      <Button variant="ghost" type="button" onClick={onReset}><RefreshCw />Дахин турших</Button>
    </div>
  );
}
