import {
  ArrowRight,
  Check,
  Compass,
  Layers,
  LayoutDashboard,
  MapPin,
  MessagesSquare,
  Target,
  UserRound,
} from "lucide-react";
import { useTranslations } from "next-intl";
import humboldtUniversity from "@/assets/home/humboldt-university.jpg";
import { FeatureCard } from "@/components/home/feature-card";
import { features } from "@/components/home/features-section";
import { SectionHeading } from "@/components/home/section-heading";
import { getPublicMetadata } from "@/components/public/metadata";
import { PageHero } from "@/components/public/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";

export const generateMetadata = () => getPublicMetadata("public.about", "about");

const facts = ["courses", "formats", "levels", "portal"] as const;

const approach = [
  { key: "structured", icon: Layers },
  { key: "practical", icon: MessagesSquare },
  { key: "guided", icon: UserRound },
  { key: "flexible", icon: MapPin },
] as const;

const slant = "[clip-path:polygon(14%_0,100%_0,86%_100%,0_100%)]";

export default function AboutPage() {
  const t = useTranslations("Pages.about");
  const tFeatures = useTranslations("Home.features");

  return (
    <>
      <PageHero
        eyebrow={t("hero.eyebrow")}
        title={t("hero.title")}
        description={t("hero.description")}
        image={humboldtUniversity}
        imageAlt={t("hero.imageAlt")}
      >
        <ButtonLink href="/levels" size="lg" className="group">
          {t("hero.levels")}
          <ArrowRight
            aria-hidden
            className="size-4 transition-transform motion-safe:group-hover:translate-x-1"
          />
        </ButtonLink>
        <ButtonLink href="/contact" variant="secondary" size="lg">
          {t("hero.contact")}
        </ButtonLink>
      </PageHero>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-12 lg:py-16">
        <div>
          <SectionHeading>{t("intro.heading")}</SectionHeading>
          <Reveal delay={100}>
            <p className="mt-5 text-lg">{t("intro.text1")}</p>
            <p className="mt-4 text-muted">{t("intro.text2")}</p>
          </Reveal>
        </div>
        <Reveal delay={150}>
          <ul className="relative overflow-hidden rounded-md bg-navy p-6 text-white sm:p-8">
            <span
              aria-hidden
              className="absolute inset-y-0 -right-10 w-1/2 bg-primary/40 [clip-path:polygon(50%_0,80%_0,50%_100%,20%_100%)]"
            />
            {facts.map((fact) => (
              <li
                key={fact}
                className="relative flex items-center gap-3 border-b border-white/15 py-4 font-semibold first:pt-0 last:border-0 last:pb-0"
              >
                <span className={`flex size-8 shrink-0 items-center justify-center bg-primary ${slant}`}>
                  <Check aria-hidden className="size-4" />
                </span>
                {t(`intro.facts.${fact}`)}
              </li>
            ))}
          </ul>
        </Reveal>
      </section>

      <section className="border-y border-border bg-surface">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-12 sm:px-6 md:grid-cols-2 lg:py-16">
          {(
            [
              { key: "vision", icon: Compass },
              { key: "mission", icon: Target },
            ] as const
          ).map(({ key, icon: Icon }, index) => (
            <Reveal key={key} delay={index * 120} className="h-full">
              <div className="group relative h-full overflow-hidden rounded-md border border-border p-6 transition duration-300 ease-smooth hover:border-primary/40 hover:shadow-md sm:p-8">
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 w-1.5 bg-primary transition-colors duration-300 group-hover:bg-brand-red"
                />
                <span className={`flex size-12 items-center justify-center bg-primary-soft text-primary ${slant}`}>
                  <Icon aria-hidden className="size-6" strokeWidth={1.75} />
                </span>
                <h2 className="mt-5 text-xl font-bold tracking-tight sm:text-2xl">
                  {t(`${key}.title`)}
                </h2>
                <p className="mt-1 text-sm font-semibold text-primary">
                  {t(`${key}.subtitle`)}
                </p>
                <p className="mt-3 text-muted sm:text-lg">{t(`${key}.text`)}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden border-t-4 border-primary bg-navy py-14 lg:py-20">
        <Reveal className="absolute inset-y-0 -left-24 w-2/3 sm:w-1/2">
          <span className="absolute inset-0 bg-primary/40 [clip-path:polygon(40%_0,62%_0,38%_100%,16%_100%)]" />
        </Reveal>
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading inverted intro={t("approach.intro")}>
            {t("approach.heading")}
          </SectionHeading>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {approach.map(({ key, icon: Icon }, index) => (
              <li key={key}>
                <Reveal delay={index * 90} className="h-full">
                  <div className="h-full rounded-md border border-white/15 bg-white/5 p-6 text-white transition duration-300 ease-smooth hover:border-white/40 hover:bg-white/10 motion-safe:hover:-translate-y-1">
                    <span className={`flex size-11 items-center justify-center bg-primary ${slant}`}>
                      <Icon aria-hidden className="size-5" />
                    </span>
                    <h3 className="mt-4 text-lg font-semibold">{t(`approach.${key}.title`)}</h3>
                    <p className="mt-2 text-white/80">{t(`approach.${key}.text`)}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
        <SectionHeading>{t("why.heading")}</SectionHeading>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-5">
          {features.map(({ key, icon }, index) => (
            <li key={key}>
              <FeatureCard
                icon={icon}
                title={tFeatures(`${key}.title`)}
                description={tFeatures(`${key}.description`)}
                delay={index * 80}
              />
            </li>
          ))}
          <li>
            <FeatureCard
              icon={LayoutDashboard}
              title={t("why.portal.title")}
              description={t("why.portal.description")}
              delay={features.length * 80}
            />
          </li>
        </ul>
      </section>

    </>
  );
}
