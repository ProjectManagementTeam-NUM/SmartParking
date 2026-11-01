import { ArrowRight, Check, CircleParking } from "lucide-react";
import type { DemoLocationId, DemoParkingSlot } from "../types";

type ParkingGridProps = { locationId: DemoLocationId; slots: readonly DemoParkingSlot[] };

function getSlotLabel(status: DemoParkingSlot["status"]) {
  if (status === "occupied") return "Эзэлсэн";
  if (status === "recommended") return "Санал болгосон";
  return "Сул";
}

function getSlotClass(status: DemoParkingSlot["status"]) {
  if (status === "available") return "is-free";
  if (status === "recommended") return "is-suggested";
  return "is-occupied";
}

export function ParkingGrid({ locationId, slots }: ParkingGridProps) {
  return (
    <div className="parking-map">
      <div className="parking-map__lane"><span>Орох</span><ArrowRight /></div>
      <div className="parking-spots">{slots.map((slot) => (
        <div key={slot.id} className={`parking-spot ${getSlotClass(slot.status)}`}>
          <span>{locationId}-{slot.id}</span>
          {slot.status === "occupied" ? <div className="mini-car"><i /><b /></div> : slot.status === "recommended" ? <Check /> : <CircleParking />}
          <small>{getSlotLabel(slot.status)}</small>
        </div>
      ))}</div>
    </div>
  );
}
