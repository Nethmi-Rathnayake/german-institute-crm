import { notFound } from "next/navigation";

// Always a 404, so it can never render instantly: validating it only logs an error.
export const instant = false;

// Unmatched URLs land here so that they render the localized not-found page.
export default function CatchAllPage() {
  notFound();
}
