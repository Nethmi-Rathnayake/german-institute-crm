import { getPageMetadata, PlaceholderPage } from "@/components/placeholder-page";

export const generateMetadata = () => getPageMetadata("support.terms");

export default function Page() {
  return <PlaceholderPage page="support.terms" />;
}
