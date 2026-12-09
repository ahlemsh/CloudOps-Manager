import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";

type Variant = "ghost" | "outline" | "surface" | "danger";

const VARIANTS: Record<Variant, string> = {
  ghost: "text-muted hover:bg-surface-2 hover:text-fg",
  outline: "border border-line text-muted hover:border-accent/50 hover:text-fg",
  surface: "bg-surface-2 border border-line text-muted hover:text-fg hover:border-accent/40",
  danger: "text-danger hover:bg-danger-soft",
};

export type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  "aria-label": string;
  variant?: Variant;
  size?: "sm" | "md";
  loading?: boolean;
  children: ReactNode;
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { variant = "ghost", size = "md", loading, className = "", children, disabled, ...rest },
  ref
) {
  const dim = size === "sm" ? "size-8" : "size-9";
  return (
    <button
      ref={ref}
      type="button"
      disabled={disabled || loading}
      className={`inline-grid ${dim} shrink-0 place-items-center rounded-xl transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {loading ? <LoaderCircle className="animate-spin" size={16} aria-hidden="true" /> : children}
    </button>
  );
});
