import { Container } from "../../components/ui/Container";
import { SectionHeading } from "../../components/ui/SectionHeading";
import { features } from "../../data/landingContent";
import { revealDelay } from "../../lib/animation";

export function FeaturesSection() {
  return (
    <section className="section section--features" id="technology">
      <Container>
        <div className="split-heading"><SectionHeading eyebrow="Технологи" title="Технологиор шийдсэн ухаалаг удирдлага" /><p>Зогсоолын физик орчин, мэдээллийн урсгал, хяналтын интерфэйсийг нэгэн цул ажиллагаа болгон зохион байгуулна.</p></div>
        <div className="feature-grid">
          {features.map(({ title, description, icon: Icon, image, imageAlt }, index) => (
            <article className={`feature-card reveal feature-card--${index + 1}`} key={title} style={revealDelay((index % 3) * 90)}>
              <div className="feature-card__visual">
                {image && <img src={image} alt={imageAlt ?? ""} loading="lazy" decoding="async" />}
                <span className="feature-card__icon" aria-hidden="true"><Icon /></span>
                <span className="visual-grid" aria-hidden="true" />
              </div>
              <div><span className="feature-index">/ 0{index + 1}</span><h3>{title}</h3><p>{description}</p></div>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
