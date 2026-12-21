import { ArrowRight, CircleCheck, GraduationCap, TrendingUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import neuschwansteinCastle from "@/assets/home/neuschwanstein-castle.jpg";
import { SectionHeading } from "@/components/home/section-heading";
import { LevelGuide } from "@/components/public/level-guide";
import { getPublicMetadata } from "@/components/public/metadata";
import { PageHero } from "@/components/public/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/loading-state";
import { Reveal } from "@/components/ui/reveal";
import { getLevels } from "@/lib/students/queries";

export const generateMetadata = () => getPublicMetadata("public.levels", "levels");

const process = [
  { key: "choose", icon: GraduationCap },
  { key: "confirm", icon: CircleCheck },
  { key: "follow", icon: TrendingUp },
] as const;

export default function LevelsPage() {
  const t = useTranslations("Pages.levels");

  return (
    <>
      <PageHero
        eyebrow={t("hero.eyebrow")}
        title={t("hero.title")}
        description={t("hero.description")}
        image={neuschwansteinCastle}
        imageAlt={t("hero.imageAlt")}
      >
        <ButtonLink href="/register" size="lg" className="group">
          {t("hero.register")}
          <ArrowRight
            aria-hidden
            className="size-4 transition-transform motion-safe:group-hover:translate-x-1"
          />
        </ButtonLink>
        <ButtonLink href="#how-levels-work" variant="secondary" size="lg">
          {t("hero.help")}
        </ButtonLink>
      </PageHero>

      <Suspense
        fallback={
          <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6">
            <Skeleton className="h-40" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <LevelsFromDatabase />
      </Suspense>

      {/* In the design of the testimonials band of the homepage. */}
      <section
        id="how-levels-work"
        className="relative scroll-mt-24 overflow-hidden border-t-4 border-primary bg-navy py-14 lg:py-20"
      >
        <Reveal className="absolute inset-y-0 -right-24 w-2/3 sm:w-1/2">
          <span className="absolute inset-0 bg-primary/40 [clip-path:polygon(40%_0,62%_0,38%_100%,16%_100%)]" />
          <span className="absolute inset-0 bg-white/5 [clip-path:polygon(68%_0,76%_0,52%_100%,44%_100%)]" />
        </Reveal>
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading inverted intro={t("process.intro")}>
            {t("process.heading")}
          </SectionHeading>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {process.map(({ key, icon: Icon }, index) => (
              <li key={key}>
                <Reveal delay={index * 100} className="h-full">
                  <div className="h-full rounded-md border border-white/15 bg-white/5 p-6 text-white transition duration-300 ease-smooth hover:border-white/40 hover:bg-white/10">
                    <span className="flex items-center gap-3">
                      <span className="flex size-10 items-center justify-center bg-primary font-bold [clip-path:polygon(14%_0,100%_0,86%_100%,0_100%)]">
                        {index + 1}
                      </span>
                      <Icon aria-hidden className="size-5 text-white/70" />
                    </span>
                    <h3 className="mt-4 text-lg font-semibold">{t(`process.${key}.title`)}</h3>
                    <p className="mt-2 text-white/80">{t(`process.${key}.text`)}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}

/** The levels come from the database, like on the registration page. */
async function LevelsFromDatabase() {
  return <LevelGuide levels={await getLevels()} />;
}
