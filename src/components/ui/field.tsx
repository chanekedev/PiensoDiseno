import type { ComponentProps } from "react";

import type { ForcedState } from "@/components/ui/button";

/*
 * A labelled text input with hint and error. The label is always visible
 * (never placeholder-only); the error is tied with aria-describedby and
 * aria-invalid, and says what to do, not just what went wrong.
 */

export const inputClass =
  "min-h-12 w-full min-w-0 rounded-none border border-ink/35 bg-paper px-4 text-md text-ink " +
  "transition-[border-color,box-shadow] duration-(--dur-short) ease-out placeholder:text-muted " +
  "is-hover:border-ink " +
  "is-focus:border-ink is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus " +
  "is-disabled:cursor-not-allowed is-disabled:bg-paper-2 is-disabled:text-muted is-disabled:border-rule " +
  "aria-invalid:border-error aria-invalid:shadow-[inset_0_0_0_1px_var(--color-error)]";

type FieldProps = Omit<ComponentProps<"input">, "id"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
  /** Hide the label visually when the surrounding heading already names the field. */
  labelHidden?: boolean;
  forceState?: Exclude<ForcedState, "loading" | "active">;
};

export function Field({ id, label, hint, error, labelHidden, forceState, disabled, className = "", ...props }: FieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={`grid content-start gap-2 ${className}`}>
      <label htmlFor={id} className={labelHidden ? "visually-hidden" : "text-sm font-bold"}>
        {label}
      </label>
      <input
        id={id}
        className={inputClass}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        disabled={disabled || forceState === "disabled"}
        data-force={forceState}
        {...props}
      />
      {hint ? (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-sm text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
