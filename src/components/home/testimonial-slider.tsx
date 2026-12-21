"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState, type ReactNode } from "react";
import { Reveal } from "@/components/ui/reveal";
import { SliderButton } from "@/components/ui/slider-button";
import { cn } from "@/lib/cn";
import { cardStep, moveCards, useAutoplay } from "./autoplay";

/** Long enough to read a comment. */
const AUTOPLAY_INTERVAL_MS = 5000;

/** A looping row of testimonials that advances by itself, by swipe or by buttons. */
export function TestimonialSlider({
  label,
  slides,
}: {
  label: string;
  slides: ReactNode[];
}) {
  const t = useTranslations("Home.testimonials");
  const trackRef = useRef<HTMLUListElement>(null);
  // Counts through the copies too.
  const [position, setPosition] = useState(0);

  const { isPlaying, togglePlaying, holdAutoplay } = useAutoplay(
    trackRef,
    AUTOPLAY_INTERVAL_MS,
  );
  const current = position % slides.length;

  function handleArrow(direction: 1 | -1) {
    holdAutoplay();
    if (trackRef.current) moveCards(trackRef.current, direction);
  }

  function handleScroll() {
    const track = trackRef.current;
    // The width is 0 while the page is hidden by client navigation.
    if (track?.clientWidth) {
      setPosition(Math.round(track.scrollLeft / cardStep(track)));
    }
  }

  return (
    <div role="group" aria-label={label} className="mt-4">
      <Reveal>
        {/* The padding, cancelled by the negative margins, leaves room for the
            cards' shadow, which the scroll container would clip. */}
        <ul
          ref={trackRef}
          onScroll={handleScroll}
          onTouchStart={holdAutoplay}
          onTouchMove={holdAutoplay}
          onWheel={holdAutoplay}
          className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-6 overflow-x-auto overflow-y-hidden overscroll-x-contain px-4 py-8 [scrollbar-width:none] motion-safe:scroll-smooth sm:-mx-6 sm:scroll-px-6 sm:px-6"
        >
          {/* Rendered twice so that the last slide leads on to the first. */}
          {[...slides, ...slides].map((slide, index) => (
            <li
              key={index}
              aria-hidden={index >= slides.length}
              // Counted per set, so a card and its copy always look the same.
              data-offset={(index - current + slides.length) % slides.length}
              className="w-[88%] shrink-0 snap-start sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]"
            >
              {slide}
            </li>
          ))}
        </ul>
      </Reveal>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
        <Reveal className="motion-reduce:hidden">
          <SliderButton
            icon={isPlaying ? Pause : Play}
            label={isPlaying ? t("pause") : t("play")}
            onClick={togglePlaying}
          />
        </Reveal>
        <Reveal delay={90}>
          <SliderButton
            icon={ChevronLeft}
            label={t("previous")}
            onClick={() => handleArrow(-1)}
          />
        </Reveal>
        <Reveal delay={180}>
          <SliderButton
            icon={ChevronRight}
            label={t("next")}
            onClick={() => handleArrow(1)}
          />
        </Reveal>
        <p aria-live={isPlaying ? "off" : "polite"} className="ml-3 text-sm text-muted">
          {t("position", { current: current + 1, total: slides.length })}
        </p>
        <div aria-hidden className="flex gap-1.5">
          {slides.map((_, index) => (
            <span
              key={index}
              className={cn(
                "h-1 w-6 transition-colors duration-300 sm:w-10",
                index === current ? "bg-primary" : "bg-border",
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
