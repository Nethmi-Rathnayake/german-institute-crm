import { LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

const variants = {
  primary: "border-navy bg-navy text-white hover:border-primary hover:bg-primary",
  secondary: "border-primary bg-surface text-primary hover:bg-primary-soft",
  accent: "border-primary bg-primary text-white hover:border-navy hover:bg-navy",
  /** Outline for navy or photo backgrounds. */
  inverted: "border-white text-white hover:bg-white/15 focus-visible:outline-white",
  ghost: "border-transparent text-foreground hover:bg-primary-soft",
  danger: "border-danger bg-danger text-white hover:opacity-90",
};

const sizes = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-base",
};

type ButtonStyle = {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
};

/** For plain anchors, e.g. downloads. Otherwise use the components below. */
export function buttonClasses(
  { variant = "primary", size = "md" }: ButtonStyle,
  className?: string,
) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-sm border font-semibold whitespace-nowrap transition duration-300 ease-smooth hover:shadow-lg motion-safe:hover:-translate-y-1 disabled:pointer-events-none disabled:opacity-60",
    variants[variant],
    sizes[size],
    className,
  );
}

type ButtonProps = ComponentProps<"button"> & ButtonStyle & { loading?: boolean };

export function Button({
  variant,
  size,
  loading = false,
  disabled,
  type = "button",
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, size }, className)}
      {...props}
    >
      {loading && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

/** A link styled as a button. Use it for navigation, and Button for actions. */
export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Link> & ButtonStyle) {
  return <Link className={buttonClasses({ variant, size }, className)} {...props} />;
}
