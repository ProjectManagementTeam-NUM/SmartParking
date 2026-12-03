import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "inverse";
export type ButtonSize = "md" | "lg";

interface StyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-blue-600 text-white shadow-[0_2px_3px_rgb(11_27_58/0.04),0_1px_1px_rgb(11_27_58/0.06)] hover:bg-blue-700",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-canvas",
  inverse: "bg-surface text-ink hover:bg-subtle",
};

const sizes: Record<ButtonSize, string> = {
  // 44 px: the minimum touch target (Figma draws MD at 40).
  md: "h-11 px-4 text-body-s font-medium",
  lg: "h-12 px-[22px] text-h4 font-semibold",
};

function buttonClass({ variant = "primary", size = "md" }: StyleProps, extra = "") {
  return `inline-flex items-center justify-center rounded-ds-md text-center transition-colors active:opacity-85 ${variants[variant]} ${sizes[size]} ${extra}`;
}

/** Primary = main action (blue). Secondary = outlined. Inverse = on navy surfaces. */
export function Button({
  variant,
  size,
  className,
  type = "button",
  ...rest
}: StyleProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={buttonClass({ variant, size }, className)} {...rest} />;
}

/** Same look as Button, for navigation (hash routes keep the phone's back button working). */
export function ButtonLink({
  variant,
  size,
  className,
  ...rest
}: StyleProps & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a className={buttonClass({ variant, size }, className)} {...rest} />;
}
