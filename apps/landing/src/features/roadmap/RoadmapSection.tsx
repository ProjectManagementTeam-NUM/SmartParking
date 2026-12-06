import { ArrowUpRight } from "lucide-react";
import { Container } from "../../components/ui/Container";
import { SectionHeading } from "../../components/ui/SectionHeading";
import { roadmap } from "../../data/landingContent";
import { revealDelay } from "../../lib/animation";

export function RoadmapSection() {
  return (
    <section className="section section--roadmap" id="roadmap"><Container>
      <div className="split-heading"><SectionHeading eyebrow="Хөгжлийн зураглал" title="Ирээдүйн хөгжлийн боломжууд" /><p><strong>Ирээдүйн боломж</strong> — Доорх чиглэлүүд нь одоогийн бэлэн функц биш, цаашдын хөгжүүлэлтийн боломжит зураглал юм.</p></div>
      <div className="roadmap-list">{roadmap.map((item, index) => (
        <article className="roadmap-item reveal" key={item} style={revealDelay((index % 3) * 70)}><span>{String(index + 1).padStart(2, "0")}</span><h3>{item}</h3><ArrowUpRight /></article>
      ))}</div>
    </Container></section>
  );
}
