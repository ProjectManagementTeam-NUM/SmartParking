import { ArrowRight, CircleParking, Info, MapPin } from "lucide-react";
import { Container } from "../../../components/ui/Container";
import { SectionHeading } from "../../../components/ui/SectionHeading";
import { DEMO_LOCATIONS, DEMO_LOCATION_IDS } from "../data/demoLocations";
import { countAvailableSlots, useParkingDemo } from "../hooks/useParkingDemo";
import { ParkingGrid } from "./ParkingGrid";
import { ParkingStatus } from "./ParkingStatus";

export function ParkingDemo() {
  const demo = useParkingDemo();

  return (
    <section className="section section--demo" id="demo"><Container className="demo-layout">
      <div className="demo-copy reveal"><SectionHeading eyebrow="Интерактив демо" title="SmartParking-ийг өөрөө туршаад үз" description="Хоёр байршлын төлөвийг сонгон үзэж, систем сул байргүй үед өөр байршлыг хэрхэн санал болгохыг туршина уу." />
        <div className="demo-note"><Info /><span><strong>Туршилтын мэдээлэл</strong>Энэ хэсэгт бодит зогсоолын мэдээлэл ашиглаагүй.</span></div>
        <div className="location-tabs" role="tablist" aria-label="Зогсоол сонгох">{DEMO_LOCATION_IDS.map((locationId) => {
          const availableCount = countAvailableSlots(DEMO_LOCATIONS[locationId]);
          return <button key={locationId} className={demo.selectedLocationId === locationId ? "is-active" : ""} type="button" role="tab" aria-selected={demo.selectedLocationId === locationId} onClick={() => demo.selectLocation(locationId)}><MapPin /><span><strong>Зогсоол {locationId}</strong><small>{availableCount ? `${availableCount} сул байр` : "Дүүрсэн"}</small></span></button>;
        })}</div>
        {demo.selectedLocationId === "B" && <button className="suggestion" type="button" onClick={() => demo.selectLocation("A")}><span><CircleParking />B зогсоол дүүрсэн тул A зогсоолыг санал болгож байна.</span><ArrowRight /></button>}
      </div>
      <div className="demo-panel reveal" role="tabpanel" aria-label={`Зогсоол ${demo.selectedLocationId}-ийн загвар`}>
        <div className="demo-panel__header"><div><span>Сонгосон байршил</span><h3>Зогсоол {demo.selectedLocationId}</h3></div><ParkingStatus availableCount={demo.availableCount} /></div>
        <div className="demo-stats"><div><span>Нийт байр</span><strong>06</strong></div><div><span>Сул</span><strong>{String(demo.availableCount).padStart(2, "0")}</strong></div><div><span>Эзэлсэн</span><strong>{String(demo.occupiedCount).padStart(2, "0")}</strong></div></div>
        <ParkingGrid locationId={demo.selectedLocationId} slots={demo.slots} />
        <div className="map-legend"><span><i className="dot dot--free" />Сул</span><span><i className="dot dot--occupied" />Эзэлсэн</span><span><i className="dot dot--suggested" />Санал болгосон</span></div>
      </div>
    </Container></section>
  );
}
