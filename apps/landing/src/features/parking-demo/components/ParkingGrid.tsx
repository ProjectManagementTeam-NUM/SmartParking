import { ACCESSIBLE_LABELS, SENSOR_NO, SITE_LAYOUT, type Slot } from "@smart-parking/shared";
import { ArrowDown, CarFront, Check, CircleHelp, CircleParking } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { DemoLocationId } from "../types";

type ParkingGridProps = {
  locationId: DemoLocationId;
  slots: readonly Slot[];
  recommendedSlotId: string | null;
};

function getSlotClass(slot: Slot, recommendedSlotId: string | null) {
  if (slot.state === "FREE")
    return slot.id === recommendedSlotId ? "is-free is-suggested" : "is-free";
  if (slot.state === "UNKNOWN") return "is-unknown";
  return "is-occupied";
}

export function ParkingGrid({ locationId, slots, recommendedSlotId }: ParkingGridProps) {
  const { t } = useTranslation();
  const slotsByLabel = new Map(slots.map((slot) => [slot.label, slot]));

  function renderSlot(label: string) {
    const slot = slotsByLabel.get(label);
    if (!slot) return <div className="parking-spot parking-spot--missing" aria-hidden="true" />;
    const recommended = slot.id === recommendedSlotId;
    const sensor = SENSOR_NO[slot.label];
    const stateLabel = t(`slot.state.${slot.state}`);

    return (
      <div key={slot.id} className={`parking-spot ${getSlotClass(slot, recommendedSlotId)}`}>
        <div className="parking-spot__top">
          <strong>{slot.label}</strong>
          {ACCESSIBLE_LABELS.includes(slot.label) && (
            <span aria-label={t("slot.accessible")}>♿</span>
          )}
        </div>
        {slot.state === "OCCUPIED" ? (
          <CarFront />
        ) : slot.state === "UNKNOWN" ? (
          <CircleHelp />
        ) : (
          <CircleParking />
        )}
        <small>{stateLabel}</small>
        {recommended && (
          <span className="suggest-tag">
            <Check /> {t("slot.suggested")}
          </span>
        )}
        {sensor && (
          <span className="sensor-tag">
            {sensor} · {t("slot.source.LIVE")}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="parking-map">
      <div className="parking-map__gate">
        <span />
        Орох хаалт
      </div>
      <div className="parking-spots">
        {SITE_LAYOUT[locationId].map(([left, right], rowIndex) => (
          <div className="parking-row" key={`${left}-${right}`}>
            {renderSlot(left)}
            <div className="parking-map__lane">
              {rowIndex === 0 && <span>Орох</span>}
              {rowIndex === 1 && <strong>{locationId}</strong>}
              <ArrowDown />
            </div>
            {renderSlot(right)}
          </div>
        ))}
      </div>
    </div>
  );
}
