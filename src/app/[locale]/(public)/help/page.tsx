import {
  ArrowRight,
  CreditCard,
  LifeBuoy,
  LogIn,
  ReceiptText,
  TrendingUp,
  UserPen,
  UserPlus,
} from "lucide-react";
import { useTranslations } from "next-intl";
import brandenburgGate from "@/assets/home/brandenburg-gate.jpg";
import { SectionHeading } from "@/components/home/section-heading";
import { getPublicMetadata } from "@/components/public/metadata";
import { PageHero } from "@/components/public/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { cn } from "@/lib/cn";

export const generateMetadata = () => getPublicMetadata("support.help", "help");

// The guides, in the order shown. Pages of the student area send visitors to the
// login first. Texts are in Pages.help.topics.
const topics = [
  { key: "account", icon: UserPlus, href: "/register", steps: [1, 2, 3, 4] },
  { key: "login", icon: LogIn, href: "/login", steps: [1, 2, 3] },
  { key: "profile", icon: UserPen, href: "/student/profile", steps: [1, 2, 3, 4] },
  { key: "upload", icon: ReceiptText, href: "/student/payments/new", steps: [1, 2, 3, 4] },
  { key: "status", icon: CreditCard, href: "/student/payments", steps: [1, 2, 3] },
  { key: "progress", icon: TrendingUp, href: "/student/progress", steps: [1, 2, 3] },
  { key: "support", icon: LifeBuoy, href: "/contact", steps: [1, 2] },
] as const;

const slant = "[clip-path:polygon(14%_0,100%_0,86%_100%,0_100%)]";

export default function HelpPage() {
  const t = useTranslations("Pages.help");
  const text = (key: string) => t(key as Parameters<typeof t>[0]);

  return (
    <>
      <PageHero
        eyebrow={t("hero.eyebrow")}
        title={t("hero.title")}
        description={t("hero.description")}
        image={brandenburgGate}
        imageAlt={t("hero.imageAlt")}
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
        <SectionHeading>{t("topicsHeading")}</SectionHeading>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {topics.map(({ key, icon: Icon }, index) => (
            <li key={key}>
              <Reveal delay={index * 60} className="h-full">
                <a
                  href={`#help-${key}`}
                  className="group relative flex h-full flex-col overflow-hidden rounded-md border border-border bg-surface p-5 transition duration-300 ease-smooth hover:border-primary hover:shadow-lg motion-safe:hover:-translate-y-1"
                >
                  <span
                    className={cn(
                      "flex size-11 items-center justify-center bg-primary-soft text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-white",
                      slant,
                    )}
                  >
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <span className="mt-4 font-semibold group-hover:text-primary">
                    {t(`topics.${key}.title`)}
                  </span>
                  <span className="mt-1 text-sm text-muted">{t(`topics.${key}.summary`)}</span>
                  <span
                    aria-hidden
                    className="absolute inset-x-0 bottom-0 h-0.75 origin-left scale-x-0 bg-primary transition-transform duration-500 ease-smooth group-hover:scale-x-100"
                  />
                </a>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>

      <div className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6 lg:py-16">
          {topics.map(({ key, icon: Icon, href, steps }) => (
            <Reveal key={key}>
              <section
                id={`help-${key}`}
                className="grid scroll-mt-28 gap-6 rounded-md border border-border p-5 sm:p-7 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-10"
              >
                <div className="flex flex-col items-start gap-4">
                  <span className={cn("flex size-12 items-center justify-center bg-navy text-white", slant)}>
                    <Icon aria-hidden className="size-6" />
                  </span>
                  <div>
                    <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                      {t(`topics.${key}.title`)}
                    </h2>
                    <p className="mt-2 text-muted">{t(`topics.${key}.summary`)}</p>
                  </div>
                  <ButtonLink href={href} variant="secondary" className="group">
                    {t(`topics.${key}.action`)}
                    <ArrowRight
                      aria-hidden
                      className="size-4 transition-transform motion-safe:group-hover:translate-x-1"
                    />
                  </ButtonLink>
                </div>
                <ol aria-label={t("stepsLabel")} className="flex flex-col gap-3">
                  {steps.map((step) => (
                    <li key={step} className="flex gap-4 rounded-sm bg-background p-4">
                      <span
                        aria-hidden
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center bg-primary text-sm font-bold text-white",
                          slant,
                        )}
                      >
                        {step}
                      </span>
                      <span className="pt-1">{text(`topics.${key}.steps.${step}`)}</span>
                    </li>
                  ))}
                </ol>
              </section>
            </Reveal>
          ))}
        </div>
      </div>
    </>
  );
}
