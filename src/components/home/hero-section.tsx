import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import berlinSkyline from "@/assets/home/berlin-skyline.jpg";
import brandenburgGate from "@/assets/home/brandenburg-gate.jpg";
import humboldtUniversity from "@/assets/home/humboldt-university.jpg";
import neuschwansteinCastle from "@/assets/home/neuschwanstein-castle.jpg";
import { ButtonLink } from "@/components/ui/button";
import { AnimatedHeading } from "./animated-heading";
import { HeroSlideshow } from "./hero-slideshow";

const photos = [
  { key: "brandenburgGate", image: brandenburgGate },
  { key: "neuschwanstein", image: neuschwansteinCastle },
  { key: "berlinSkyline", image: berlinSkyline },
  { key: "humboldtUniversity", image: humboldtUniversity },
] as const;

export function HeroSection() {
  const t = useTranslations("Home.hero");

  return (
    <section className="relative overflow-hidden border-b border-border bg-surface">
      <div className="mx-auto flex max-w-7xl items-center px-4 py-12 sm:px-6 sm:py-16 lg:min-h-112">
        <div className="lg:w-1/2 lg:pr-8">
          <p className="motion-safe:animate-rise mb-4 flex items-center gap-3 text-sm font-semibold tracking-wide text-primary uppercase">
            <span aria-hidden className="flex gap-1">
              <span className="h-1.5 w-8 -skew-x-[30deg] bg-primary" />
              <span className="h-1.5 w-2.5 -skew-x-[30deg] bg-brand-red" />
            </span>
            {t("eyebrow")}
          </p>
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
        {/* Two stripes of the same width beside the photo: yellow, then blue. */}
        <div className="motion-safe:animate-draw-stripe absolute inset-0 hidden lg:block lg:[clip-path:polygon(16%_0,22%_0,6%_100%,0_100%)]"
          style={{ backgroundColor: "#f5b800" }}
        />
        <div className="motion-safe:animate-draw-stripe absolute inset-0 hidden bg-primary [--enter-delay:150ms] lg:block lg:[clip-path:polygon(22%_0,28%_0,12%_100%,6%_100%)]" />
        <div className="absolute inset-0 border-y-4 border-primary lg:border-0 lg:[clip-path:polygon(28%_0,100%_0,100%_100%,12%_100%)]">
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
