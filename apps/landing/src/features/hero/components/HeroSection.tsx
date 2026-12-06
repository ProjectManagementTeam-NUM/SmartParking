import { LoaderCircle } from "lucide-react";
import { lazy, Suspense } from "react";
import { HeroContent } from "./HeroContent";

const ParkingScene = lazy(() => import("../../parking-scene"));

export function HeroSection() {
  return (
    <section className="hero" id="home" aria-labelledby="hero-title">
      <div className="hero__glow" /><HeroContent />
      <div className="hero__visual reveal is-visible">
        <Suspense fallback={<div className="scene-loader"><LoaderCircle /><span>3D загварыг бэлтгэж байна</span></div>}><ParkingScene /></Suspense>
      </div>
      <a className="scroll-cue" href="#problem" aria-label="Дараагийн хэсэг рүү очих"><span />Доош үзэх</a>
    </section>
  );
}
