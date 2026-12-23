import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";

/**
 * The opening of a public page, in the design of the homepage hero: text on the
 * left, a photo cut on the diagonal with the yellow and blue stripes on the left. On small
 * screens the photo is a strip below the text.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  image,
  imageAlt,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  image: StaticImageData;
  imageAlt: string;
  /** Buttons or links below the description. */
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-border bg-surface">
      <div className="mx-auto flex max-w-7xl items-center px-4 py-10 sm:px-6 sm:py-14 lg:min-h-88">
        <div className="lg:w-1/2 lg:pr-8">
          <p className="motion-safe:animate-rise flex items-center gap-3 text-sm font-semibold tracking-wide text-primary uppercase">
            <span aria-hidden className="flex gap-1">
              <span className="h-1.5 w-8 -skew-x-[30deg] bg-primary" />
              <span className="h-1.5 w-2.5 -skew-x-[30deg] bg-brand-red" />
            </span>
            {eyebrow}
          </p>
          <h1 className="motion-safe:animate-rise mt-4 text-3xl leading-tight font-bold tracking-tight [--enter-delay:120ms] sm:text-4xl lg:text-5xl">
            {title}
          </h1>
          <p className="motion-safe:animate-rise mt-4 max-w-xl text-muted [--enter-delay:240ms] sm:text-lg">
            {description}
          </p>
          {children && (
            <div className="motion-safe:animate-rise mt-7 flex flex-col gap-3 [--enter-delay:360ms] sm:flex-row">
              {children}
            </div>
          )}
        </div>
      </div>

      <div className="relative h-40 sm:h-56 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-1/2">
        {/* Two stripes of the same width beside the photo: yellow, then blue. */}
        <div
          className="motion-safe:animate-draw-stripe absolute inset-0 hidden lg:block lg:[clip-path:polygon(16%_0,22%_0,6%_100%,0_100%)]"
          style={{ backgroundColor: "#f5b800" }}
        />
        <div className="motion-safe:animate-draw-stripe absolute inset-0 hidden bg-primary lg:block lg:[clip-path:polygon(22%_0,28%_0,12%_100%,6%_100%)]" />
        <div className="absolute inset-0 overflow-hidden border-y-4 border-primary lg:border-0 lg:[clip-path:polygon(28%_0,100%_0,100%_100%,12%_100%)]">
          <Image
            src={image}
            alt={imageAlt}
            fill
            preload
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="motion-safe:animate-settle object-cover"
          />
        </div>
      </div>
    </section>
  );
}
