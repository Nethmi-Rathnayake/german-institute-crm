"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, type ReactNode } from "react";
import { SliderButton } from "@/components/ui/slider-button";
import { moveCards, useAutoplay } from "./autoplay";

const AUTOPLAY_INTERVAL_MS = 3000;

type CardScrollerProps = {
  label: string;
  heading: ReactNode;
  /** Shown beside the controls, e.g. a "view all" link. */
  action: ReactNode;
  /** `li` elements with a fixed width. */
  children: ReactNode;
  /** The same `li` elements again, hidden from keyboard and screen readers. */
  copies: ReactNode;
};

/** A looping row of cards that advances by itself, by swipe or by buttons. */
export function CardScroller({
  label,
  heading,
  action,
  children,
  copies,
}: CardScrollerProps) {
  const t = useTranslations("Home.courses");
  const trackRef = useRef<HTMLUListElement>(null);
  const { isPlaying, togglePlaying, holdAutoplay } = useAutoplay(
    trackRef,
    AUTOPLAY_INTERVAL_MS,
  );

  function handleArrow(direction: 1 | -1) {
    holdAutoplay();
    if (trackRef.current) moveCards(trackRef.current, direction);
  }

  return (
    <div role="region" aria-label={label}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        {heading}
        <div className="flex flex-1 items-center justify-between gap-5 sm:flex-none">
          {action}
          <div className="flex gap-2">
            <SliderButton
              icon={isPlaying ? Pause : Play}
              label={isPlaying ? t("pause") : t("play")}
              onClick={togglePlaying}
              className="motion-reduce:hidden"
            />
            <SliderButton
              icon={ChevronLeft}
              label={t("previous")}
              onClick={() => handleArrow(-1)}
            />
            <SliderButton
              icon={ChevronRight}
              label={t("next")}
              onClick={() => handleArrow(1)}
            />
          </div>
        </div>
      </div>
      {/* The padding, cancelled by the negative margins, leaves room for the
          cards' hover shadow, which the scroll container would clip. */}
      <ul
        ref={trackRef}
        onTouchStart={holdAutoplay}
        onTouchMove={holdAutoplay}
        onWheel={holdAutoplay}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-6 overflow-x-auto overflow-y-hidden overscroll-x-contain px-4 py-6 [scrollbar-width:none] motion-safe:scroll-smooth sm:-mx-6 sm:scroll-px-6 sm:px-6"
      >
        {children}
        {copies}
      </ul>
    </div>
  );
}
