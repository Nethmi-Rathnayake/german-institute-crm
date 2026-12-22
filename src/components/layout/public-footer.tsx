import { ArrowRight, ChevronRight, Mail, Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import berlinSkyline from "@/assets/home/berlin-skyline.jpg";
import { ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { contactDetails } from "@/config/contact";
import {
  footerLegalLinks,
  footerQuickLinks,
  footerSupportLinks,
  type PageLink,
} from "@/config/navigation";
import { Link } from "@/i18n/navigation";
import { Logo } from "./logo";
import { NewsletterForm } from "./newsletter-form";
import { SocialLinks } from "./social-links";

const linkClasses =
  "py-1.5 text-white/80 transition-colors hover:text-white hover:underline focus-visible:outline-white";

function FooterHeading({ children }: { children: string }) {
  return (
    <h2 className="font-semibold after:mt-3 after:block after:h-0.5 after:w-8 after:bg-white/40">
      {children}
    </h2>
  );
}

function FooterLinks({ title, links }: { title: string; links: PageLink[] }) {
  const t = useTranslations("Navigation");

  return (
    <nav aria-label={title}>
      <FooterHeading>{title}</FooterHeading>
      <ul className="mt-4">
        {links.map(({ href, labelKey }) => (
          <li key={href}>
            <Link href={href} className={`inline-flex items-center gap-2 ${linkClasses}`}>
              <ChevronRight aria-hidden className="size-3.5 text-white/50" />
              {t(labelKey)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function PublicFooter() {
  const t = useTranslations("Navigation");
  const tLayout = useTranslations("Layout");
  const tBrand = useTranslations("Brand");
  const tNewsletter = useTranslations("Newsletter");

  return (
    <footer className="bg-navy text-white">
      <section className="relative isolate overflow-hidden border-t-4 border-primary">
        <Image
          src={berlinSkyline}
          alt=""
          fill
          sizes="100vw"
          className="-z-20 object-cover grayscale"
        />
        <div className="absolute inset-0 -z-10 bg-navy/80" />
        {/* The stripe of the hero. */}
        <div
          aria-hidden
          className="absolute inset-y-0 right-0 -z-10 w-full bg-primary/35 [clip-path:polygon(72%_0,80%_0,70%_100%,62%_100%)]"
        />
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 py-14 sm:px-6 lg:flex-row lg:items-center lg:py-16">
          <Reveal className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {tLayout("ctaTitle")}
            </h2>
            <p className="mt-3 text-lg">{tLayout("ctaDescription")}</p>
          </Reveal>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <Reveal className="grid">
              <ButtonLink
                href="/register"
                variant="secondary"
                size="lg"
                className="group"
              >
                {t("auth.register")}
                <ArrowRight
                  aria-hidden
                  className="size-4 transition-transform motion-safe:group-hover:translate-x-1"
                />
              </ButtonLink>
            </Reveal>
            <Reveal delay={90} className="grid">
              <ButtonLink href="/contact" variant="inverted" size="lg">
                {t("support.contact")}
              </ButtonLink>
            </Reveal>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-8 gap-y-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.4fr_0.8fr_0.9fr_1.5fr] lg:gap-x-12 lg:py-16">
        <div className="col-span-2 lg:col-span-1">
          <Logo inverted heightClassName="h-20" />
          <p className="mt-6 max-w-xs leading-relaxed text-white/80">
            {tBrand("description")}
          </p>
          {(contactDetails.phone || contactDetails.email) && (
            <>
              <h2 className="mt-8 mb-2 text-sm font-semibold">{tLayout("contactUs")}</h2>
              <ul className="space-y-1 text-white/80">
                {contactDetails.phone && (
                  <li>
                    <a
                      href={`tel:${contactDetails.phone.replace(/\s/g, "")}`}
                      aria-label={`${tLayout("callUs")}: ${contactDetails.phone}`}
                      className="inline-flex items-center gap-2 py-1 hover:text-white hover:underline focus-visible:outline-white"
                    >
                      <Phone aria-hidden className="size-4 text-white/50" />
                      {contactDetails.phone}
                    </a>
                  </li>
                )}
                {contactDetails.email && (
                  <li>
                    <a
                      href={`mailto:${contactDetails.email}`}
                      aria-label={`${tLayout("emailUs")}: ${contactDetails.email}`}
                      className="inline-flex items-center gap-2 py-1 break-all hover:text-white hover:underline focus-visible:outline-white"
                    >
                      <Mail aria-hidden className="size-4 text-white/50" />
                      {contactDetails.email}
                    </a>
                  </li>
                )}
              </ul>
            </>
          )}
          <h2 className="mt-8 mb-3 text-sm font-semibold">{tLayout("followUs")}</h2>
          <SocialLinks />
        </div>
        <FooterLinks title={tLayout("quickLinks")} links={footerQuickLinks} />
        <FooterLinks title={tLayout("support")} links={footerSupportLinks} />
        <div className="col-span-2 self-start rounded-md border border-white/15 bg-white/5 p-6 lg:col-span-1">
          <h2 className="text-lg font-semibold">{tNewsletter("title")}</h2>
          <p className="mt-1 mb-5 text-sm text-white/80">{tNewsletter("description")}</p>
          <NewsletterForm />
        </div>
      </div>

      <div className="bg-black/20">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-4 text-sm sm:flex-row sm:px-6">
          <p className="text-white/80">{tLayout("rights")}</p>
          <nav aria-label={tLayout("legal")}>
            <ul className="flex gap-6">
              {footerLegalLinks.map(({ href, labelKey }) => (
                <li key={href}>
                  <Link href={href} className={`inline-block ${linkClasses}`}>
                    {t(labelKey)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
