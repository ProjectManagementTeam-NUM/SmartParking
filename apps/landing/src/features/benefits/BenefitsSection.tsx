import { Check } from "lucide-react";
import { Container } from "../../components/ui/Container";
import { SectionHeading } from "../../components/ui/SectionHeading";
import { benefits } from "../../data/landingContent";
import { revealDelay } from "../../lib/animation";

export function BenefitsSection() {
  return (
    <section className="section section--benefits" id="benefits"><Container>
      <SectionHeading eyebrow="Бодит үнэ цэнэ" title="Ухаалаг зогсоол — Бодит үнэ цэнэ" description="Нэг шийдэл гурван түвшинд үнэ цэнэ бүтээнэ: жолоочийн өдөр тутмын хэрэглээ, байгууллагын удирдлага, хотын дэд бүтэц." align="center" />
      <div className="benefit-grid">{benefits.map(({ title, items, icon: Icon }, index) => (
        <article className="benefit-card reveal" key={title} style={revealDelay(index * 100)}>
          <div className="benefit-card__head"><div className="icon-box"><Icon /></div><span>0{index + 1}</span></div><h3>{title}</h3>
          <ul>{items.map((item) => <li key={item}><Check />{item}</li>)}</ul>
        </article>
      ))}</div>
    </Container></section>
  );
}
