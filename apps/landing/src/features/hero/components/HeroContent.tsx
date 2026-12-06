import { ArrowDownRight, ArrowRight } from "lucide-react";
import { ButtonLink } from "../../../components/ui/Button";
import { heroValues } from "../../../data/landingContent";

export function HeroContent() {
  // Same host as the landing page, so the link also works from a phone on the demo network.
  const driverUrl =
    import.meta.env.VITE_DRIVER_URL ??
    `${window.location.protocol}//${window.location.hostname}:5173`;

  return (
    <div className="hero__copy reveal is-visible">
      <span className="eyebrow">
        <span />
        Ухаалаг хотын дэд бүтэц
      </span>
      <h1 id="hero-title">
        Зогсоолын ирээдүйг <em>ухаалгаар</em> бүтээе.
      </h1>
      <p>
        SmartParking нь мэдрэгч, автомат удирдлага болон дижитал технологид суурилан зогсоолын
        ашиглалтыг илүү ухаалаг, үр ашигтай болгох шийдэл юм.
      </p>
      <div className="hero__actions">
        <ButtonLink variant="primary" href="#solution">
          Шийдэлтэй танилцах <ArrowRight />
        </ButtonLink>
        <ButtonLink variant="ghost" href="#demo">
          Демо үзэх <ArrowDownRight />
        </ButtonLink>
        <ButtonLink variant="ghost" href={driverUrl}>
          Driver апп нээх <ArrowRight />
        </ButtonLink>
      </div>
      <div className="hero__values" aria-label="SmartParking-ийн гол үнэ цэнэ">
        {heroValues.map(({ icon: Icon, value, label }) => (
          <div key={value}>
            <Icon />
            <span>
              <strong>{value}</strong>
              <small>{label}</small>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
