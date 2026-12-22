import { ArrowRight, CircleHelp, Clock, LifeBuoy, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import berlinSkyline from "@/assets/home/berlin-skyline.jpg";
import { SectionHeading } from "@/components/home/section-heading";
import { getPublicMetadata } from "@/components/public/metadata";
import { PageHero } from "@/components/public/page-hero";
import { buttonClasses } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { contactDetails } from "@/config/contact";
import { Link } from "@/i18n/navigation";

export const generateMetadata = () => getPublicMetadata("public.contact", "contact");

const slant = "[clip-path:polygon(14%_0,100%_0,86%_100%,0_100%)]";

export default function ContactPage() {
  const t = useTranslations("Pages.contact");

  return (
    <>
      <PageHero
        eyebrow={t("hero.eyebrow")}
        title={t("hero.title")}
        description={t("hero.description")}
        image={berlinSkyline}
        imageAlt={t("hero.imageAlt")}
      />

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-8 lg:py-16">
        <div className="flex flex-col gap-6">
          <Reveal className="h-full">
            <section className="relative h-full overflow-hidden rounded-md bg-navy p-6 text-white sm:p-8">
              <span
                aria-hidden
                className="absolute inset-y-0 -right-10 w-1/2 bg-primary/40 [clip-path:polygon(50%_0,80%_0,50%_100%,20%_100%)]"
              />
              <h2 className="relative text-xl font-bold tracking-tight">{t("details.heading")}</h2>
              <ContactDetails />
            </section>
          </Reveal>
        </div>

        <Reveal delay={80} className="h-full">
          <section className="h-full rounded-md border border-border bg-surface p-5 shadow-sm sm:p-8">
            <SectionHeading className="mb-6">{t("form.heading")}</SectionHeading>
            <p className="mb-6 text-muted">{t("form.text")}</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              {contactDetails.whatsapp && (
                <a
                  href={`https://wa.me/${contactDetails.whatsapp.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses({ variant: "accent", size: "lg" }, "grow")}
                >
                  <MessageCircle aria-hidden className="size-5" />
                  {t("form.whatsapp")}
                </a>
              )}
              {contactDetails.email && (
                <a
                  href={`mailto:${contactDetails.email}`}
                  className={buttonClasses({ variant: "secondary", size: "lg" }, "grow")}
                >
                  <Mail aria-hidden className="size-5" />
                  {t("form.email")}
                </a>
              )}
            </div>
          </section>
        </Reveal>

        <div className="lg:col-span-2">
          <Reveal delay={120}>
            <section>
              <h2 className="font-semibold">{t("details.quick")}</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                <QuickLink
                  href="/faq"
                  page="faq"
                  icon={<CircleHelp aria-hidden className="size-5" />}
                />
                <QuickLink
                  href="/help"
                  page="help"
                  icon={<LifeBuoy aria-hidden className="size-5" />}
                />
              </ul>
            </section>
          </Reveal>
        </div>
      </div>
    </>
  );
}

/** Only the details configured in src/config/contact.ts, which are never invented. */
function ContactDetails() {
  const t = useTranslations("Pages.contact.details");
  const { email, phone, address, hours } = contactDetails;
  const linkClasses = "underline-offset-4 hover:underline";
  const items = [
    email && {
      key: "email" as const,
      icon: Mail,
      value: (
        <a href={`mailto:${email}`} className={linkClasses}>
          {email}
        </a>
      ),
    },
    phone && {
      key: "phone" as const,
      icon: Phone,
      value: (
        <a href={`tel:${phone.replace(/\s/g, "")}`} className={linkClasses}>
          {phone}
        </a>
      ),
    },
    address && {
      key: "address" as const,
      icon: MapPin,
      value: <span className="whitespace-pre-line">{address}</span>,
    },
    hours && {
      key: "hours" as const,
      icon: Clock,
      value: <span className="whitespace-pre-line">{hours}</span>,
    },
  ].filter((item) => !!item);

  if (!items.length) {
    return <p className="relative mt-4 text-white/80">{t("none")}</p>;
  }

  return (
    <dl className="relative mt-5 flex flex-col gap-4">
      {items.map(({ key, icon: Icon, value }) => (
        <div key={key} className="flex gap-3">
          <span className={`flex size-9 shrink-0 items-center justify-center bg-primary ${slant}`}>
            <Icon aria-hidden className="size-4" />
          </span>
          <div className="min-w-0 break-words">
            <dt className="text-sm text-white/70">{t(key)}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

type QuickLinkProps = { href: "/faq" | "/help"; icon: ReactNode; page: "faq" | "help" };

function QuickLink({ href, icon, page }: QuickLinkProps) {
  const t = useTranslations();

  return (
    <li>
      <Link
        href={href}
        className="group flex items-center gap-4 rounded-md border border-border bg-surface p-4 transition duration-300 ease-smooth hover:border-primary hover:shadow-md"
      >
        <span className={`flex size-10 shrink-0 items-center justify-center bg-primary-soft text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-white ${slant}`}>
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{t(`Navigation.support.${page}`)}</span>
          <span className="block text-sm text-muted">{t(`Pages.contact.details.${page}Text`)}</span>
        </span>
        <ArrowRight
          aria-hidden
          className="size-4 shrink-0 text-primary transition-transform motion-safe:group-hover:translate-x-1"
        />
      </Link>
    </li>
  );
}
