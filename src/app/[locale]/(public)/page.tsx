import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CoursesSection } from "@/components/home/courses-section";
import { FeaturesSection } from "@/components/home/features-section";
import { HeroSection } from "@/components/home/hero-section";
import { TestimonialsSection } from "@/components/home/testimonials-section";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Home.metadata");
  return { title: t("title"), description: t("description") };
}

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <FeaturesSection />
      <CoursesSection />
      <TestimonialsSection />
    </>
  );
}
