import type { CSSProperties } from "react";

type RevealStyle = CSSProperties & { "--delay": string };

export function revealDelay(milliseconds: number): RevealStyle {
  return { "--delay": `${milliseconds}ms` };
}
