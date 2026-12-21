import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import berlinSkyline from "@/assets/home/berlin-skyline.jpg";
import brandenburgGate from "@/assets/home/brandenburg-gate.jpg";
import elbphilharmonie from "@/assets/home/elbphilharmonie.jpg";
import humboldtUniversity from "@/assets/home/humboldt-university.jpg";
import neuschwansteinCastle from "@/assets/home/neuschwanstein-castle.jpg";
import { ButtonLink } from "@/components/ui/button";
import { AnimatedHeading } from "./animated-heading";
import { HeroSlideshow } from "./hero-slideshow";

const photos = [
  { key: "brandenburgGate", image: brandenburgGate },
  { key: "neuschwanstein", image: neuschwansteinCastle },
  { key: "berlinSkyline", image: berlinSkyline },
  { key: "elbphilharmonie", image: elbphilharmonie },
  { key: "humboldtUniversity", image: humboldtUniversity },
] as const;

export function HeroSection() {
  const t = useTranslations("Home.hero");

  return (
    <section className="relative overflow-hidden border-b border-border bg-surface">
      <div className="mx-auto flex max-w-7xl items-center px-4 py-12 sm:px-6 sm:py-16 lg:min-h-112">
        <div className="lg:w-1/2 lg:pr-8">
          <AnimatedHeading
            lines={[t("titleLine1"), t("titleLine2")]}
            className="text-4xl leading-tight font-bold tracking-tight sm:text-5xl"
          />
          <p className="motion-safe:animate-rise mt-5 max-w-xl text-lg text-muted [--enter-delay:900ms]">{t("description")}</p>
          <div className="motion-safe:animate-rise mt-8 flex flex-col gap-3 [--enter-delay:1050ms] sm:flex-row">
            <ButtonLink href="/levels" size="lg" className="group">
              {t("exploreCourses")}
              <ArrowRight
                aria-hidden
                className="size-4 transition-transform motion-safe:group-hover:translate-x-1"
              />
            </ButtonLink>
            <ButtonLink href="/about" variant="secondary" size="lg">
              {t("aboutUs")}
            </ButtonLink>
          </div>
        </div>
      </div>

      {/* Below the text on small screens, the right half from `lg` up. */}
      <div className="relative h-64 sm:h-96 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-1/2">
        <div className="motion-safe:animate-draw-stripe absolute inset-0 hidden bg-primary lg:block lg:[clip-path:polygon(16%_0,30%_0,14%_100%,0_100%)]" />
        <div className="absolute inset-0 border-t-4 border-primary lg:border-0 lg:[clip-path:polygon(22%_0,100%_0,100%_100%,6%_100%)]">
          <HeroSlideshow
            slides={photos.map(({ key, image }) => ({
              image,
              alt: t(`images.${key}`),
            }))}
          />
        </div>
      </div>
    </section>
  );
}
