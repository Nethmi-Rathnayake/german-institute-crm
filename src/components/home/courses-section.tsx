import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import berlinSkyline from "@/assets/home/berlin-skyline.jpg";
import brandenburgGate from "@/assets/home/brandenburg-gate.jpg";
import humboldtUniversity from "@/assets/home/humboldt-university.jpg";
import neuschwansteinCastle from "@/assets/home/neuschwanstein-castle.jpg";
import { Reveal } from "@/components/ui/reveal";
import { Link } from "@/i18n/navigation";
import { CardScroller } from "./card-scroller";
import { SectionHeading } from "./section-heading";

// Illustrative previews only, not the levels configured in the database.
const previews = [
  { key: "a1", image: humboldtUniversity },
  { key: "a2", image: berlinSkyline },
  { key: "b1", image: neuschwansteinCastle },
  { key: "b2", image: brandenburgGate },
] as const;

const arrowClasses =
  "size-4 transition-transform motion-safe:group-hover:translate-x-1";
// Narrow enough that the next card always peeks in.
const itemClasses = "w-[82%] shrink-0 snap-start sm:w-[42%] lg:w-[30%]";

function CourseCard({
  preview: { key, image },
  isCopy = false,
}: {
  preview: (typeof previews)[number];
  isCopy?: boolean;
}) {
  const t = useTranslations("Home.courses");

  return (
    <Link
      href="/levels"
      tabIndex={isCopy ? -1 : undefined}
      className="group flex h-full flex-col overflow-hidden rounded-md border border-border bg-surface transition duration-300 ease-smooth hover:border-primary hover:shadow-lg motion-safe:hover:-translate-y-1"
    >
      <div className="relative overflow-hidden">
        <Image
          src={image}
          alt={t(`${key}.imageAlt`)}
          sizes="(min-width: 1280px) 370px, (min-width: 1024px) 30vw, (min-width: 640px) 42vw, 82vw"
          className="aspect-video w-full object-cover transition-transform duration-700 ease-smooth motion-safe:group-hover:scale-105"
        />
        {/* Darkens towards the tag, so it stays legible on bright photos. */}
        <span
          aria-hidden
          className="absolute inset-0 bg-linear-to-br from-navy/45 via-transparent to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-100"
        />
        {/* The level code, cut on the slant of the hero photo. The title names it too. */}
        <span
          aria-hidden
          className="absolute top-0 left-0 bg-primary py-1.5 pr-7 pl-4 text-sm font-bold tracking-wide text-white transition-colors duration-300 [clip-path:polygon(0_0,100%_0,82%_100%,0_100%)] group-hover:bg-navy"
        >
          {key.toUpperCase()}
        </span>
      </div>
      <div className="flex flex-1 items-center justify-between gap-3 p-4">
        <div>
          <h3 className="font-semibold">{t(`${key}.title`)}</h3>
          <p className="mt-1 text-sm text-muted">{t(`${key}.description`)}</p>
        </div>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-primary-soft text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-white">
          <ArrowRight aria-hidden className={arrowClasses} />
        </span>
      </div>
    </Link>
  );
}

export function CoursesSection() {
  const t = useTranslations("Home.courses");

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <CardScroller
        label={t("heading")}
        heading={<SectionHeading>{t("heading")}</SectionHeading>}
        action={
          <Link
            href="/levels"
            className="group inline-flex items-center gap-2 py-2 text-sm font-semibold text-primary hover:underline"
          >
            {t("viewAll")}
            <ArrowRight aria-hidden className={arrowClasses} />
          </Link>
        }
        copies={previews.map((preview) => (
          <li key={preview.key} aria-hidden className={itemClasses}>
            <CourseCard preview={preview} isCopy />
          </li>
        ))}
      >
        {previews.map((preview, index) => (
          <li key={preview.key} className={itemClasses}>
            <Reveal delay={index * 90} className="h-full">
              <CourseCard preview={preview} />
            </Reveal>
          </li>
        ))}
      </CardScroller>
    </section>
  );
}
