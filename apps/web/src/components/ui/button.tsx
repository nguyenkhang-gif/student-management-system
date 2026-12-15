import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "border-accent bg-accent text-white enabled:hover:bg-accent-hover",
  secondary: "border-control bg-surface text-ink enabled:hover:bg-hover",
  danger: "border-danger bg-danger text-white enabled:hover:bg-danger-hover",
};

interface ButtonProps extends ComponentProps<"button"> {
  variant?: keyof typeof VARIANTS;
}

/** Does not submit a form unless `type="submit"` is given. */
export function Button({
  variant = "secondary",
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`h-10 rounded-control border px-4 font-semibold whitespace-nowrap transition-colors disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
