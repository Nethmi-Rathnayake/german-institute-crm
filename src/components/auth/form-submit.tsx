import { Button } from "@/components/ui/button";
import { FormMessage } from "./form-message";
import type { FormResult } from "./use-auth-action";

type FormSubmitProps = {
  label: string;
  loading: boolean;
  /** Outcome of the last submission, announced to screen readers. */
  result: FormResult | null;
};

export function FormSubmit({ label, loading, result }: FormSubmitProps) {
  return (
    <div>
      <div role="status" className="not-empty:mb-4">
        {result && (
          <FormMessage tone={result.ok ? "success" : "error"} message={result.message} />
        )}
      </div>
      <Button type="submit" size="lg" loading={loading} className="w-full">
        {label}
      </Button>
    </div>
  );
}
