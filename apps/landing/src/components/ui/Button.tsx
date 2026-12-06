import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "ghost" | "small" | "light" | "outline-light";

const variantClasses: Record<ButtonVariant, string> = {
  primary: "button--primary",
  ghost: "button--ghost",
  small: "button--small",
  light: "button--light",
  "outline-light": "button--outline-light",
};

type SharedProps = { variant: ButtonVariant; children: ReactNode; className?: string };

export function ButtonLink({ variant, className = "", children, ...props }: SharedProps & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a className={`button ${variantClasses[variant]} ${className}`.trim()} {...props}>{children}</a>;
}

export function Button({ variant, className = "", children, ...props }: SharedProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={`button ${variantClasses[variant]} ${className}`.trim()} {...props}>{children}</button>;
}
