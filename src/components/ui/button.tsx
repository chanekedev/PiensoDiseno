import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "quiet";
type Size = "md" | "sm";

/** Preview hook: force a state in /componentes. Never set in product code. */
export type ForcedState = "hover" | "focus" | "active" | "disabled" | "loading";

const base =
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-pill border font-body font-bold no-underline " +
  "transition-[background-color,border-color,color,transform] duration-(--dur-short) ease-out " +
  "is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus " +
  "is-active:translate-y-px is-active:duration-(--dur-micro) " +
  "is-disabled:cursor-not-allowed is-disabled:opacity-55 is-disabled:translate-y-0 " +
  "is-loading:cursor-progress motion-reduce:transition-colors " +
  /* 44px hit target even on the small size */
  "before:absolute before:-inset-y-1 before:inset-x-0 before:content-['']";

const variants: Record<Variant, string> = {
  primary: "border-ink bg-ink text-paper is-hover:bg-ink-2 is-hover:border-ink-2 is-active:bg-ink is-active:border-ink",
  quiet: "border-ink bg-paper text-ink is-hover:bg-paper-2 is-active:bg-paper-3",
};

const sizes: Record<Size, string> = {
  md: "min-h-12 px-6 text-md",
  sm: "min-h-10 px-4 text-sm",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${className}`;
}

function Spinner() {
  return (
    <span
      aria-hidden
      className="keep-motion size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent"
    />
  );
}

type ButtonProps = Omit<ComponentProps<"button">, "children"> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  forceState?: ForcedState;
  children: ReactNode;
};

/** A button with all eight states. Error and success belong to the form around it. */
export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  forceState,
  type = "button",
  className,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass(variant, size, className)}
      disabled={disabled || forceState === "disabled"}
      aria-busy={loading || forceState === "loading" || undefined}
      data-force={forceState}
      {...props}
    >
      {loading || forceState === "loading" ? <Spinner /> : null}
      {children}
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: Variant;
  size?: Size;
  forceState?: ForcedState;
};

export function ButtonLink({ variant = "primary", size = "md", forceState, className, ...props }: ButtonLinkProps) {
  return <Link className={buttonClass(variant, size, className)} data-force={forceState} {...props} />;
}
