import { useEffect, useRef, useState, type RefObject } from "react";

/** How long autoplay waits after the visitor has moved the cards. */
const INTERACTION_PAUSE_MS = 6000;

/** Distance between the starts of two neighbouring cards. */
export function cardStep(track: HTMLElement) {
  const [first, second] = track.children;
  return second.getBoundingClientRect().left - first.getBoundingClientRect().left;
}

/** Moves by one card. The track holds every card twice, so it can loop. */
export function moveCards(track: HTMLElement, direction: 1 | -1) {
  const count = track.children.length / 2;
  const step = cardStep(track);
  let index = Math.round(track.scrollLeft / step);

  // Both halves look the same, so this jump between them is invisible.
  if (direction === 1 && index >= count) index -= count;
  else if (direction === -1 && index === 0) index += count;
  else {
    track.scrollTo({ left: (index + direction) * step });
    return;
  }
  track.scrollTo({ left: index * step, behavior: "instant" });
  track.scrollTo({ left: (index + direction) * step });
}

/** Whether autoplay should hold: out of view, in use, or motion is unwanted. */
export function shouldWait(element: HTMLElement) {
  const { top, bottom, width } = element.getBoundingClientRect();
  const isOnScreen = width > 0 && top < window.innerHeight && bottom > 0;
  // Touch screens keep :hover after a tap, so only trust it with a mouse.
  const isPointedAt =
    window.matchMedia("(hover: hover)").matches && element.matches(":hover");

  return (
    document.hidden ||
    !isOnScreen ||
    isPointedAt ||
    element.querySelector(":focus-visible") !== null ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Advances a looping track, see `moveCards`, while the visitor is not using it. */
export function useAutoplay(
  trackRef: RefObject<HTMLElement | null>,
  intervalMs: number,
) {
  const waitUntil = useRef(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      const track = trackRef.current;
      if (!track || performance.now() < waitUntil.current || shouldWait(track)) return;
      moveCards(track, 1);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [isPlaying, intervalMs, trackRef]);

  return {
    isPlaying,
    togglePlaying: () => setIsPlaying(!isPlaying),
    holdAutoplay: () => {
      waitUntil.current = performance.now() + INTERACTION_PAUSE_MS;
    },
  };
}
