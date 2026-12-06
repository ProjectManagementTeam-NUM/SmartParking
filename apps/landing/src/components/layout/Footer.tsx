import { ArrowUp } from "lucide-react";

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer__top">
        <a className="brand" href="#home" aria-label="SmartParking нүүр хуудас"><span className="brand__mark" aria-hidden="true"><span /></span>SmartParking</a>
        <nav aria-label="Хөл хэсгийн цэс"><a href="#problem">Төслийн тухай</a><a href="#solution">Шийдэл</a><a href="#benefits">Давуу тал</a><a href="#contact">Холбоо барих</a></nav>
        <a className="back-to-top" href="#home" aria-label="Хуудасны эхэнд очих"><ArrowUp /></a>
      </div>
      <div className="footer__bottom"><span>© 2026 SmartParking</span><span>Ухаалаг хотын дэд бүтцийн шийдэл</span></div>
    </footer>
  );
}
