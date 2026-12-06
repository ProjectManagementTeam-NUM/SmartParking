import { ArrowUpRight, Building2, Check, CircleParking, MapPin } from "lucide-react";
import { Container } from "../../components/ui/Container";
import { SectionHeading } from "../../components/ui/SectionHeading";
import { investmentPoints } from "../../data/landingContent";

export function InvestmentSection() {
  return (
    <section className="section section--investment" id="investment"><div className="investment-glow" /><Container className="investment-layout">
      <div className="reveal"><SectionHeading eyebrow="Хөрөнгө оруулалтын боломж" title="Өнөөдрийн шийдэл. Маргаашийн боломж." description="SmartParking нь зогсоолын өдөр тутмын асуудлыг технологиор шийдэхээс гадна байгууллага, худалдааны төв, сургууль болон олон нийтийн үйлчилгээний орчинд өргөжих боломжтой шийдэл юм." />
        <ul className="investment-points">{investmentPoints.map((point) => <li key={point}><Check />{point}</li>)}</ul>
        <a className="text-link" href="#contact">Хамтын ажиллагааны талаар ярилцах <ArrowUpRight /></a>
      </div>
      <div className="expansion-visual reveal" aria-label="Нэг зогсоолоос олон байршил руу өргөжих боломжийн зураглал">
        <div className="expansion-core"><CircleParking /><span>SmartParking</span><small>Нэгдсэн систем</small></div>
        <span className="connection connection--1" /><span className="connection connection--2" /><span className="connection connection--3" />
        <div className="site-node site-node--1"><Building2 /><span><strong>Их сургууль</strong><small>Байршил 01</small></span></div>
        <div className="site-node site-node--2"><MapPin /><span><strong>Худалдааны төв</strong><small>Байршил 02</small></span></div>
        <div className="site-node site-node--3"><Building2 /><span><strong>Байгууллага</strong><small>Байршил 03</small></span></div>
        <span className="expansion-caption">Нэг систем · Олон байршил</span>
      </div>
    </Container></section>
  );
}
