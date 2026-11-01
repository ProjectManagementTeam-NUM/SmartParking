import { Footer } from "../components/layout/Footer";
import { Navbar } from "../components/layout/Navbar";
import { BenefitsSection } from "../features/benefits";
import { ContactSection } from "../features/contact";
import { FeaturesSection } from "../features/features-section";
import { HeroSection } from "../features/hero";
import { InvestmentSection } from "../features/investment";
import { ParkingDemo } from "../features/parking-demo";
import { ProblemSection } from "../features/problem";
import { RoadmapSection } from "../features/roadmap";
import { SolutionSection } from "../features/solution";
import { useScrollReveal } from "../hooks/useScrollReveal";

export function App() {
  useScrollReveal();

  return (
    <div className="site">
      <a className="skip-link" href="#main-content">Үндсэн агуулга руу очих</a>
      <Navbar />
      <main id="main-content">
        <HeroSection />
        <ProblemSection />
        <SolutionSection />
        <FeaturesSection />
        <ParkingDemo />
        <BenefitsSection />
        <InvestmentSection />
        <RoadmapSection />
        <ContactSection />
      </main>
      <Footer />
    </div>
  );
}
