import { useId, type ReactNode } from "react";

type ControlProps = {
  id: string;
  required?: boolean;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
};

type FormFieldProps = {
  label: string;
  hint?: ReactNode;
  /** Validation message, e.g. `errors.email?.message` from React Hook Form. */
  error?: string;
  required?: boolean;
  /** Spread the given props on the control to connect it to label and messages. */
  children: (control: ControlProps) => ReactNode;
};

/**
 * @example
 * <FormField label={t("email")} error={errors.email?.message} required>
 *   {(control) => <Input type="email" {...control} {...register("email")} />}
 * </FormField>
 */
export function FormField({ label, hint, error, required, children }: FormFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(" ");

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {required && (
          <span aria-hidden className="text-danger">
            {" *"}
          </span>
        )}
      </label>
      {children({
        id,
        required,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy || undefined,
      })}
      {hint && (
        <div id={hintId} className="text-sm text-muted">
          {hint}
        </div>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
