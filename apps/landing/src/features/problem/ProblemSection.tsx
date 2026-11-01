import { Container } from "../../components/ui/Container";
import { SectionHeading } from "../../components/ui/SectionHeading";
import { problems } from "../../data/landingContent";
import { revealDelay } from "../../lib/animation";

export function ProblemSection() {
  return (
    <section className="section section--problem" id="problem">
      <Container>
        <SectionHeading eyebrow="Асуудал" title="Зогсоол хайх нь яагаад асуудал хэвээр байна вэ?" description="Зогсоолын мэдээлэл харагдахгүй байх тусам жолоочийн цаг, байгууллагын нөөц, хотын хөдөлгөөнд үл үзэгдэх дарамт үүсдэг." />
        <div className="card-grid card-grid--four">
          {problems.map(({ title, description, icon: Icon }, index) => (
            <article className="info-card reveal" key={title} style={revealDelay(index * 80)}>
              <span className="info-card__number">0{index + 1}</span><div className="icon-box"><Icon /></div><h3>{title}</h3><p>{description}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
