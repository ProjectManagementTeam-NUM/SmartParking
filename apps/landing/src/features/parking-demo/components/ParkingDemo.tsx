import { ArrowRight, CircleParking, Info, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Container } from "../../../components/ui/Container";
import { SectionHeading } from "../../../components/ui/SectionHeading";
import { DEMO_LOCATION_IDS } from "../data/demoLocations";
import { useParkingDemo } from "../hooks/useParkingDemo";
import { ParkingGrid } from "./ParkingGrid";
import { ParkingStatus } from "./ParkingStatus";

export function ParkingDemo() {
  const demo = useParkingDemo();
  const { t } = useTranslation();

  return (
    <section className="section section--demo" id="demo">
      <Container className="demo-layout">
        <div className="demo-copy reveal">
          <SectionHeading
            eyebrow="Интерактив демо"
            title="SmartParking-ийг өөрөө туршаад үз"
            description="Хоёр байршлын төлөвийг сонгон үзэж, систем сул байргүй үед өөр байршлыг хэрхэн санал болгохыг туршина уу."
          />
          <div className={`demo-note ${demo.isLive ? "demo-note--live" : ""}`}>
            <Info />
            <span>
              <strong>{demo.isLive ? "Бодит цагийн мэдээлэл" : "Туршилтын мэдээлэл"}</strong>
              {demo.isLive
                ? "Backend болон мэдрэгчийн хамгийн сүүлийн төлөвийг харуулж байна."
                : demo.isLoading
                  ? "API-тай холбогдож байна. Түр хугацаанд demo өгөгдөл харуулж байна."
                  : "API холбогдоогүй тул demo өгөгдөл харуулж байна."}
            </span>
          </div>
          <div className="location-tabs" role="tablist" aria-label="Зогсоол сонгох">
            {DEMO_LOCATION_IDS.map((locationId) => {
              const availableCount = demo.summaries[locationId]?.freeCount ?? 0;
              return (
                <button
                  key={locationId}
                  className={demo.selectedLocationId === locationId ? "is-active" : ""}
                  type="button"
                  role="tab"
                  aria-selected={demo.selectedLocationId === locationId}
                  onClick={() => demo.selectLocation(locationId)}
                >
                  <MapPin />
                  <span>
                    <strong>Зогсоол {locationId}</strong>
                    <small>{availableCount ? `${availableCount} сул байр` : "Дүүрсэн"}</small>
                  </span>
                </button>
              );
            })}
          </div>
          {demo.selectedLocationId === "B" &&
            demo.summaries.B?.status === "FULL" &&
            (demo.summaries.A?.freeCount ?? 0) > 0 && (
              <button className="suggestion" type="button" onClick={() => demo.selectLocation("A")}>
                <span>
                  <CircleParking />B зогсоол дүүрсэн тул A зогсоолыг санал болгож байна.
                </span>
                <ArrowRight />
              </button>
            )}
        </div>
        <div
          className="demo-panel reveal"
          role="tabpanel"
          aria-label={`Зогсоол ${demo.selectedLocationId}-ийн загвар`}
        >
          <div className="demo-panel__header">
            <div>
              <span>Сонгосон байршил</span>
              <h3>Зогсоол {demo.selectedLocationId}</h3>
            </div>
            <ParkingStatus availableCount={demo.availableCount} />
          </div>
          <div className="demo-stats">
            <div>
              <span>Нийт байр</span>
              <strong>{String(demo.totalCount).padStart(2, "0")}</strong>
            </div>
            <div>
              <span>{t("slot.state.FREE")}</span>
              <strong>{String(demo.availableCount).padStart(2, "0")}</strong>
            </div>
            <div>
              <span>{t("slot.state.OCCUPIED")}</span>
              <strong>{String(demo.occupiedCount).padStart(2, "0")}</strong>
            </div>
            <div>
              <span>{t("slot.state.UNKNOWN")}</span>
              <strong>{String(demo.unknownCount).padStart(2, "0")}</strong>
            </div>
          </div>
          <ParkingGrid
            locationId={demo.selectedLocationId}
            slots={demo.slots}
            recommendedSlotId={demo.recommendedSlotId}
          />
          <div className="map-legend">
            <span>
              <i className="dot dot--free" />
              {t("slot.state.FREE")}
            </span>
            <span>
              <i className="dot dot--occupied" />
              {t("slot.state.OCCUPIED")}
            </span>
            <span>
              <i className="dot dot--unknown" />
              {t("slot.state.UNKNOWN")}
            </span>
            <span>
              <i className="dot dot--suggested" />
              {t("slot.suggested")}
            </span>
          </div>
        </div>
      </Container>
    </section>
  );
}
