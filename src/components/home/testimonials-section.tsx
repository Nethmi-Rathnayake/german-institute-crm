import { Quote, User } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "./section-heading";
import { TestimonialSlider } from "./testimonial-slider";

// Placeholders only. Publish a testimonial here once a student has approved it.
const samples = ["lessons", "progress", "portal"] as const;

export function TestimonialsSection() {
  const t = useTranslations("Home.testimonials");

  return (
    <section className="relative pt-14 pb-12 lg:pt-20 lg:pb-16">
      {/* Ends behind the cards, so they overlap its lower edge. */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 bottom-72 overflow-hidden border-t-4 border-primary bg-navy"
      >
        {/* The diagonal stripes of the hero, quietly, on both sides. */}
        <Reveal className="absolute inset-y-0 -right-24 w-2/3 sm:w-1/2">
          <span className="absolute inset-0 bg-primary/40 [clip-path:polygon(40%_0,62%_0,38%_100%,16%_100%)]" />
          <span className="absolute inset-0 bg-white/5 [clip-path:polygon(68%_0,76%_0,52%_100%,44%_100%)]" />
        </Reveal>
        <Reveal delay={150} className="absolute inset-y-0 -left-24 hidden w-1/3 lg:block">
          <span className="absolute inset-0 bg-primary/30 [clip-path:polygon(60%_0,72%_0,48%_100%,36%_100%)]" />
        </Reveal>
      </div>
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto flex max-w-2xl flex-col items-center">
          <Reveal>
            <Badge tone="warning">{t("badge")}</Badge>
          </Reveal>
          <SectionHeading inverted centered intro={t("intro")} className="mt-4">
            {t("heading")}
          </SectionHeading>
        </div>
        <TestimonialSlider
          label={t("heading")}
          slides={samples.map((key) => (
            <figure
              key={key}
              className="relative flex h-full min-h-72 flex-col overflow-hidden rounded-md border border-border bg-surface p-6 shadow-lg transition duration-500 ease-smooth featured:border-primary featured:bg-primary featured:text-white featured:shadow-xl sm:p-8 motion-safe:featured:-translate-y-2"
            >
              <Quote
                aria-hidden
                strokeWidth={1.25}
                className="absolute top-4 right-5 size-14 text-primary-soft transition-colors duration-500 featured:text-white/15"
              />
              <p className="relative text-sm font-semibold text-primary transition-colors duration-500 featured:text-white">
                {t(`topics.${key}`)}
              </p>
              <blockquote className="relative mt-8 text-lg leading-relaxed font-medium">
                {t(key)}
              </blockquote>
              <figcaption className="relative mt-auto flex items-center gap-4 pt-8">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-sm bg-primary-soft text-primary">
                  <User aria-hidden className="size-6" />
                </span>
                <span>
                  <span className="block font-semibold">{t("name")}</span>
                  <span className="block text-sm text-muted transition-colors duration-500 featured:text-white/80">
                    {t("level")}
                  </span>
                </span>
              </figcaption>
            </figure>
          ))}
        />
      </div>
    </section>
  );
}
