import { useId, type ComponentProps, type ReactNode } from "react";

type CheckboxProps = Omit<ComponentProps<"input">, "type" | "id" | "className"> & {
  /** May contain links. */
  label: ReactNode;
  error?: string;
};

export function Checkbox({ label, error, ...props }: CheckboxProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div>
      <div className="flex items-start gap-3">
        <input
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="mt-3 size-5 shrink-0 accent-navy aria-invalid:outline-1 aria-invalid:outline-danger"
          {...props}
        />
        <label htmlFor={id} className="py-3 text-sm">
          {label}
        </label>
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
