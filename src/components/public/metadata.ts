import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { PageKey } from "@/config/navigation";

type PublicPage = "levels" | "about" | "contact" | "faq" | "help";

/** Title from the menu label, description from the page's own texts. */
export async function getPublicMetadata(page: PageKey, texts: PublicPage): Promise<Metadata> {
  const [tNavigation, tPages] = await Promise.all([
    getTranslations("Navigation"),
    getTranslations("Pages"),
  ]);
  return { title: tNavigation(page), description: tPages(`${texts}.description`) };
}
