import { useEffect } from "react";
import { useReducedMotion } from "./useReducedMotion";

const REVEAL_SELECTOR = ".reveal:not(.is-visible)";

export function useScrollReveal() {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR);

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px" });

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [prefersReducedMotion]);
}
