import { ArrowRight } from "lucide-react";
import { Container } from "../../components/ui/Container";
import { SectionHeading } from "../../components/ui/SectionHeading";
import { processSteps } from "../../data/landingContent";
import { revealDelay } from "../../lib/animation";

export function SolutionSection() {
  return (
    <section className="section section--solution" id="solution">
      <Container>
        <SectionHeading eyebrow="Нэгдсэн шийдэл" title="Нэг систем. Илүү ухаалаг зогсоол." description="Төхөөрөмжөөс хэрэглэгчийн дэлгэц хүртэлх мэдээллийн урсгалыг нэг ойлгомжтой системд холбоно." align="center" />
        <div className="process-flow">
          {processSteps.map(({ title, description, icon: Icon }, index) => (
            <div className="process-step reveal" key={title} style={revealDelay(index * 110)}>
              <div className="process-step__top"><span>0{index + 1}</span><div className="icon-box"><Icon /></div></div><h3>{title}</h3><p>{description}</p>
              {index < processSteps.length - 1 && <ArrowRight className="process-arrow" aria-hidden="true" />}
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
