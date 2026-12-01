"use client";

import { useFormStatus } from "react-dom";
import { useTransition, type ReactNode } from "react";

/** A submit button that shows it's working. */
export function Submit({ children, className = "btn", pendingText }: { children: ReactNode; className?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? (pendingText ?? "Saving…") : children}
    </button>
  );
}

/** Asks first, then submits its form (for deletes). */
export function ConfirmSubmit({ children, message, className = "btn-danger" }: { children: ReactNode; message: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}

/** A select that saves as soon as it changes. */
export function AutoSelect({
  value,
  options,
  onSave,
  className = "input py-1",
  label,
}: {
  value: string;
  options: { value: string; label: string; group?: string }[];
  onSave: (value: string) => Promise<void>;
  className?: string;
  label: string;
}) {
  const [pending, start] = useTransition();
  const groups = [...new Set(options.map((o) => o.group ?? ""))];
  return (
    <select
      aria-label={label}
      className={`${className} ${pending ? "opacity-50" : ""}`}
      defaultValue={value}
      onChange={(e) => start(() => onSave(e.target.value))}
    >
      {groups.map((g) =>
        g ? (
          <optgroup key={g} label={g}>
            {options
              .filter((o) => o.group === g)
              .map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
          </optgroup>
        ) : (
          options
            .filter((o) => !o.group)
            .map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))
        ),
      )}
    </select>
  );
}

/** A checkbox that saves straight away. */
export function AutoCheck({ checked, onSave, label }: { checked: boolean; onSave: (checked: boolean) => Promise<void>; label: string }) {
  const [pending, start] = useTransition();
  return (
    <input
      type="checkbox"
      aria-label={label}
      className={`size-5 shrink-0 cursor-pointer rounded-md accent-brand ${pending ? "opacity-50" : ""}`}
      defaultChecked={checked}
      onChange={(e) => start(() => onSave(e.target.checked))}
    />
  );
}

/** A small button that runs an action (e.g. delete a row), asking first when `confirmText` is set. */
export function ActionButton({ action, children, confirmText, className = "btn-danger px-2 py-1" }: { action: () => Promise<void>; children: ReactNode; confirmText?: string; className?: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      onClick={() => {
        if (confirmText && !confirm(confirmText)) return;
        start(() => action());
      }}
    >
      {children}
    </button>
  );
}

export function CopyButton({ text, children = "Copy" }: { text: string; children?: ReactNode }) {
  return (
    <button
      type="button"
      className="btn-quiet"
      onClick={async (e) => {
        const button = e.currentTarget;
        await navigator.clipboard.writeText(text);
        const before = button.textContent;
        button.textContent = "Copied";
        setTimeout(() => (button.textContent = before), 1500);
      }}
    >
      {children}
    </button>
  );
}

export function PrintButton() {
  return (
    <button type="button" className="btn-quiet" onClick={() => window.print()}>
      Print / save PDF
    </button>
  );
}
