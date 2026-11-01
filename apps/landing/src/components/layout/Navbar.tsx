import { Menu, X } from "lucide-react";
import { useState } from "react";
import { useScrolled } from "../../hooks/useScrolled";
import { ButtonLink } from "../ui/Button";

const navigationLinks = [
  ["Нүүр", "#home"], ["Асуудал", "#problem"], ["Шийдэл", "#solution"],
  ["Давуу тал", "#benefits"], ["Хөрөнгө оруулагчдад", "#investment"], ["Холбоо барих", "#contact"],
] as const;

export function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const isScrolled = useScrolled();
  const closeMenu = () => setIsMenuOpen(false);

  return (
    <header className={`navbar ${isScrolled ? "navbar--scrolled" : ""}`}>
      <a className="brand" href="#home" aria-label="SmartParking нүүр хуудас"><span className="brand__mark" aria-hidden="true"><span /></span>SmartParking</a>
      <nav className={`navlinks ${isMenuOpen ? "navlinks--open" : ""}`} aria-label="Үндсэн цэс">
        {navigationLinks.map(([label, href]) => <a key={href} href={href} onClick={closeMenu}>{label}</a>)}
        <ButtonLink variant="small" href="#demo" onClick={closeMenu}>Демо үзэх</ButtonLink>
      </nav>
      <button className="menu-button" type="button" aria-expanded={isMenuOpen} aria-label={isMenuOpen ? "Цэс хаах" : "Цэс нээх"} onClick={() => setIsMenuOpen((value) => !value)}>
        {isMenuOpen ? <X /> : <Menu />}
      </button>
    </header>
  );
}
