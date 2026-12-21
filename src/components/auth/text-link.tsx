import type { ComponentProps } from "react";
import { Link } from "@/i18n/navigation";

export function TextLink(props: Omit<ComponentProps<typeof Link>, "className">) {
  return (
    <Link
      // The padding enlarges the touch area without moving the text.
      className="py-1.5 font-semibold text-primary underline underline-offset-4 hover:text-navy"
      {...props}
    />
  );
}
