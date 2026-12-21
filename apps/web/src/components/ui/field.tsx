import { useId, type ComponentProps, type ReactNode } from "react";

const controlClass =
  "block h-10 w-full rounded-control border border-control bg-surface px-3 aria-invalid:border-danger";

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
}

export function TextField({ label, hint, error, ...props }: FieldProps & ComponentProps<"input">) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error}>
      <input {...props} {...getControlProps(id, hint, error)} className={controlClass} />
    </FieldFrame>
  );
}

export function SelectField({
  label,
  hint,
  error,
  ...props
}: FieldProps & ComponentProps<"select">) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error}>
      <select {...props} {...getControlProps(id, hint, error)} className={controlClass} />
    </FieldFrame>
  );
}

function getControlProps(id: string, hint?: string, error?: string) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ");
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy || undefined,
  };
}

function FieldFrame({
  id,
  label,
  hint,
  error,
  children,
}: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
