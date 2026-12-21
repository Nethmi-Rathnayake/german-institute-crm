"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { shouldWait } from "./autoplay";

const SLIDE_INTERVAL_MS = 5000;

type HeroSlideshowProps = {
  slides: { image: StaticImageData; alt: string }[];
};

/** Photos that cross-fade in place, filling the positioned parent. */
export function HeroSlideshow({ slides }: HeroSlideshowProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [{ current, previous }, setShown] = useState({ current: 0, previous: 0 });

  useEffect(() => {
    const timer = setInterval(() => {
      const root = rootRef.current;
      if (!root || shouldWait(root)) return;
      const next = (current + 1) % slides.length;
      // On a slow connection, keep the current photo until the next has loaded.
      const image = root.children[next].querySelector("img");
      if (!image?.complete || !image.naturalWidth) return;
      setShown({ current: next, previous: current });
    }, SLIDE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [current, slides.length]);

  return (
    <div ref={rootRef} className="absolute inset-0 isolate">
      {slides.map(({ image, alt }, index) => (
        <div
          key={image.src}
          aria-hidden={index !== current}
          className={cn(
            "absolute inset-0 transition-opacity duration-1000",
            // The previous photo stays opaque underneath, so the background
            // never shows through while the next one fades in.
            index === current && "z-20",
            index === previous && index !== current && "z-10",
            index === current || index === previous ? "opacity-100" : "opacity-0",
          )}
        >
          <Image
            src={image}
            alt={alt}
            fill
            preload={index === 0}
            fetchPriority={index === 0 ? "high" : "low"}
            sizes="(min-width: 1024px) 50vw, 100vw"
            className={cn("object-cover", index === 0 && "motion-safe:animate-settle")}
          />
        </div>
      ))}
    </div>
  );
}
