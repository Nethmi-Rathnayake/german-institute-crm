import { getPageMetadata, PlaceholderPage } from "@/components/placeholder-page";

export const generateMetadata = () => getPageMetadata("support.privacy");

export default function Page() {
  return <PlaceholderPage page="support.privacy" />;
}
