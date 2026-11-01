import { ArrowRight, Mail, MessageCircle } from "lucide-react";
import { ButtonLink } from "../../components/ui/Button";

export function ContactSection() {
  return (
    <section className="section section--contact" id="contact"><div className="contact-panel reveal">
      <div className="contact-panel__orb" /><span className="eyebrow"><span />Хамтын ажиллагаа</span>
      <h2>Илүү ухаалаг зогсоолыг <em>хамтдаа</em> бүтээе.</h2>
      <p>SmartParking шийдлийг байгууллагынхаа хэрэгцээнд нэвтрүүлэх, туршилтад хамтрах эсвэл төслийн талаар дэлгэрэнгүй мэдээлэл авахыг хүсвэл бидэнтэй холбогдоорой.</p>
      <div className="contact-actions">
        <ButtonLink variant="light" href="mailto:smartparking.project@example.com?subject=SmartParking%20хамтын%20ажиллагаа"><MessageCircle />Хамтран ажиллах</ButtonLink>
        <ButtonLink variant="outline-light" href="mailto:smartparking.project@example.com?subject=SmartParking%20төслийн%20талаар"><Mail />Төслийн талаар <ArrowRight /></ButtonLink>
      </div>
      <small className="contact-placeholder">Туршилтын холбоо барих хаяг: smartparking.project@example.com</small>
    </div></section>
  );
}
