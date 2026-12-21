import { useLayoutEffect, useRef, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";

/**
 * For forms that put filters in the address. `toHref` gets the raw form values.
 * The controls are uncontrolled and named like the filters.
 */
export function useFilterForm(
  filters: Record<string, string | number>,
  toHref: (values: Record<string, unknown>) => string,
) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const shownRef = useRef(JSON.stringify(filters));
  const [isPending, startTransition] = useTransition();

  // The address also changes through links and the browser's Back button. While it
  // stays the same, leave alone what the user is typing.
  useLayoutEffect(() => {
    const form = formRef.current;
    const state = JSON.stringify(filters);
    if (!form || shownRef.current === state) return;
    shownRef.current = state;
    for (const [name, value] of Object.entries(filters)) {
      const control = form.elements.namedItem(name);
      if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement) {
        control.value = String(value);
      }
    }
  }, [filters]);

  function apply() {
    if (!formRef.current) return;
    const href = toHref(Object.fromEntries(new FormData(formRef.current)));
    startTransition(() => router.push(href));
  }

  return { formRef, isPending, apply };
}
