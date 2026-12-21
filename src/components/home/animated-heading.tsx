import type { CSSProperties } from "react";

const LETTER_DELAY_MS = 45;

/** Pairs each word with the position of its first letter in the whole heading. */
function numberWords(lines: string[]) {
  let position = 0;
  return lines.map((line) =>
    line.split(" ").map((word) => {
      const start = position;
      position += word.length;
      return { word, start };
    }),
  );
}

/** A page heading whose letters appear one by one, continuing across lines. */
export function AnimatedHeading({
  lines,
  className,
}: {
  lines: string[];
  className?: string;
}) {
  return (
    // The label keeps screen readers from spelling out single letters, and
    // translate="no" keeps browser translation from garbling them.
    <h1 aria-label={lines.join(" ")} translate="no" className={className}>
      {numberWords(lines).map((words, lineIndex) => (
        <span key={lineIndex} aria-hidden className="block">
          {words.map(({ word, start }, wordIndex) => (
            <span key={start}>
              {wordIndex > 0 && " "}
              {/* Keeps the letters of a word on one line. */}
              <span className="inline-block whitespace-nowrap">
                {Array.from(word).map((letter, index) => (
                  <span
                    key={index}
                    className="motion-safe:animate-letter inline-block"
                    style={
                      {
                        "--enter-delay": `${(start + index) * LETTER_DELAY_MS}ms`,
                      } as CSSProperties
                    }
                  >
                    {letter}
                  </span>
                ))}
              </span>
            </span>
          ))}
        </span>
      ))}
    </h1>
  );
}
