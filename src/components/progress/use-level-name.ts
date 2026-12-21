import { useLocale, useTranslations } from "next-intl";
import type { Level } from "@/lib/students/types";

/** The standard levels, which have a name in `Levels` and a description in `Pages.levels`. */
const TRANSLATED_CODES = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type TranslatedCode = (typeof TRANSLATED_CODES)[number];

export const isTranslated = (code: string): code is TranslatedCode =>
  (TRANSLATED_CODES as readonly string[]).includes(code);

/**
 * Level names come from the database, in English, and English shows them as they
 * are. Other languages show the name from their `Levels` messages for the standard
 * levels, and the database name for any other level. Only the display changes.
 */
export function useLevelName() {
  const locale = useLocale();
  const t = useTranslations("Levels");
  return ({ code, name }: Pick<Level, "code" | "name">) =>
    locale !== "en" && isTranslated(code) ? t(code) : name;
}
