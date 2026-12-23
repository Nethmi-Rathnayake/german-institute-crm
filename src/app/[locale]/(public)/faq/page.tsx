import {
  ArrowRight,
  BookOpen,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  Mail,
  UserPlus,
} from "lucide-react";
import { useTranslations } from "next-intl";
import humboldtUniversity from "@/assets/home/humboldt-university.jpg";
import { SectionHeading } from "@/components/home/section-heading";
import { Disclosure } from "@/components/public/disclosure";
import { getPublicMetadata } from "@/components/public/metadata";
import { PageHero } from "@/components/public/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";

export const generateMetadata = () => getPublicMetadata("support.faq", "faq");

// The questions of each group, in the order shown. Texts are in Pages.faq.groups.
const groups = [
  { key: "levels", icon: GraduationCap, items: ["which", "choose", "change"] },
  { key: "account", icon: UserPlus, items: ["register", "verify", "forgot", "deactivated"] },
  { key: "learning", icon: BookOpen, items: ["format", "progress"] },
  { key: "payments", icon: CreditCard, items: ["how", "upload", "confirm", "rejected"] },
  { key: "portal", icon: LayoutDashboard, items: ["dashboard", "profile"] },
  { key: "contact", icon: Mail, items: ["reach"] },
] as const;

export default function FaqPage() {
  const t = useTranslations("Pages.faq");

  return (
    <>
      <PageHero
        eyebrow={t("hero.eyebrow")}
        title={t("hero.title")}
        description={t("hero.description")}
        image={humboldtUniversity}
        imageAlt={t("hero.imageAlt")}
      />

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12 lg:py-16">
        {/* Topics: a row of links on small screens, a list beside the questions on large ones. */}
        <nav aria-label={t("topics")} className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="text-sm font-semibold tracking-wide text-muted uppercase">{t("topics")}</h2>
          <ul className="mt-3 flex flex-wrap gap-2 lg:flex-col lg:gap-1">
            {groups.map(({ key, icon: Icon }) => (
              <li key={key}>
                <a
                  href={`#faq-${key}`}
                  className="flex items-center gap-2 rounded-sm border border-border bg-surface px-3 py-2 text-sm font-medium transition-colors hover:border-primary hover:text-primary lg:border-transparent lg:bg-transparent lg:hover:bg-surface"
                >
                  <Icon aria-hidden className="size-4 shrink-0 text-primary" />
                  {t(`groups.${key}.title`)}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex flex-col gap-10">
          {groups.map(({ key, items }) => (
            <section key={key} id={`faq-${key}`} className="scroll-mt-28">
              <SectionHeading>{t(`groups.${key}.title`)}</SectionHeading>
              <div className="mt-5 flex flex-col gap-3">
                {items.map((item, index) => (
                  <Reveal key={item} delay={index * 60}>
                    <Disclosure title={t(`groups.${key}.items.${item}.q` as Parameters<typeof t>[0])}>
                      <p>{t(`groups.${key}.items.${item}.a` as Parameters<typeof t>[0])}</p>
                    </Disclosure>
                  </Reveal>
                ))}
              </div>
            </section>
          ))}

          <Reveal>
            <section className="relative overflow-hidden rounded-md bg-navy p-6 text-white sm:p-8">
              <span
                aria-hidden
                className="absolute inset-y-0 -right-10 w-1/2 bg-primary/40 [clip-path:polygon(50%_0,80%_0,50%_100%,20%_100%)]"
              />
              <div className="relative">
                <h2 className="text-2xl font-bold tracking-tight">{t("more.title")}</h2>
                <p className="mt-2 max-w-xl text-white/80">{t("more.text")}</p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <ButtonLink href="/help" variant="secondary" className="group">
                    {t("more.help")}
                    <ArrowRight
                      aria-hidden
                      className="size-4 transition-transform motion-safe:group-hover:translate-x-1"
                    />
                  </ButtonLink>
                  <ButtonLink href="/contact" variant="inverted">
                    {t("more.contact")}
                  </ButtonLink>
                </div>
              </div>
            </section>
          </Reveal>
        </div>
      </div>
    </>
  );
}
