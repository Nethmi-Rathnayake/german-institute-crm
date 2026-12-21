import { BookOpen, Check, Ear, MessageCircle, PenLine, UserCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { SectionHeading } from "@/components/home/section-heading";
import { isTranslated, useLevelName, type TranslatedCode } from "@/components/progress/use-level-name";
import { Notice } from "@/components/ui/notice";
import { Reveal } from "@/components/ui/reveal";
import { cn } from "@/lib/cn";
import type { Level } from "@/lib/students/types";

const skills = [
  { key: "listening", icon: Ear },
  { key: "speaking", icon: MessageCircle },
  { key: "reading", icon: BookOpen },
  { key: "writing", icon: PenLine },
] as const;

/** The CEFR groups, by the letter of the code. */
const groups = { A: "basic", B: "independent", C: "proficient" } as const;
const groupOf = (code: string) => groups[code[0] as keyof typeof groups];

const anchor = (code: string) => `level-${code.toLowerCase()}`;
const slant = "[clip-path:polygon(14%_0,100%_0,86%_100%,0_100%)]";

/**
 * The active levels from the database. The standard ones (A1 to C2) are described
 * from the messages; any other level shows its stored description only.
 */
export function LevelGuide({ levels }: { levels: Level[] | null }) {
  const t = useTranslations("Pages.levels");

  if (!levels?.length) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <Notice tone="error">{t("unavailable")}</Notice>
      </div>
    );
  }

  return (
    <>
      <LevelLadder levels={levels} />
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 pb-14 sm:px-6 lg:gap-8 lg:pb-20">
        {levels.map((level, index) => (
          <LevelDetails key={level.id} level={level} index={index} />
        ))}
      </div>
    </>
  );
}

/** The levels as rising steps, each a link to its description. */
function LevelLadder({ levels }: { levels: Level[] }) {
  const t = useTranslations("Pages.levels");
  const levelName = useLevelName();

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <SectionHeading intro={t("overview.intro")}>{t("overview.heading")}</SectionHeading>
      <ol className="mt-8 grid grid-cols-2 items-end gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {levels.map((level, index) => {
          const group = groupOf(level.code);
          return (
            <li key={level.id}>
              <Reveal delay={index * 80}>
                <a
                  href={`#${anchor(level.code)}`}
                  className="group flex flex-col justify-end overflow-hidden rounded-md border border-border bg-surface p-4 transition duration-300 ease-smooth hover:border-primary hover:shadow-lg motion-safe:hover:-translate-y-1 lg:min-h-(--step)"
                  // Each step is a little taller than the one before.
                  style={{ "--step": `${7 + index * 1.75}rem` } as CSSProperties}
                >
                  {group && (
                    <span className="text-xs font-semibold tracking-wide text-muted uppercase">
                      {t(`overview.${group}`)}
                    </span>
                  )}
                  <span className="mt-2 flex items-center gap-2">
                    <span
                      className={cn(
                        "bg-primary px-3 py-1 text-sm font-bold text-white transition-colors duration-300 group-hover:bg-navy",
                        slant,
                      )}
                    >
                      {level.code}
                    </span>
                  </span>
                  <span className="mt-2 font-semibold group-hover:text-primary">
                    {levelName(level)}
                  </span>
                </a>
              </Reveal>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function LevelDetails({ level, index }: { level: Level; index: number }) {
  const levelName = useLevelName();
  const name = levelName(level);

  return (
    <Reveal>
      <article
        id={anchor(level.code)}
        // Keeps the heading below the sticky header after following a link.
        className="relative scroll-mt-28 overflow-hidden rounded-md border border-border bg-surface shadow-sm"
      >
        <span
          aria-hidden
          className={cn("absolute inset-y-0 left-0 w-1.5", index % 2 ? "bg-navy" : "bg-primary")}
        />
        <div className="flex flex-col gap-5 p-5 pl-7 sm:p-7 sm:pl-9">
          <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span
              aria-hidden
              className={cn("bg-navy px-4 py-2 text-xl font-bold text-white", slant)}
            >
              {level.code}
            </span>
            <h2 className="text-2xl font-bold tracking-tight">
              <span className="sr-only">{level.code} – </span>
              {name}
            </h2>
          </header>
          {isTranslated(level.code) ? (
            <StandardLevel code={level.code} />
          ) : (
            level.description && <p className="max-w-3xl text-muted">{level.description}</p>
          )}
        </div>
      </article>
    </Reveal>
  );
}

function StandardLevel({ code }: { code: TranslatedCode }) {
  const t = useTranslations("Pages.levels");

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-10">
      <div className="flex flex-col gap-5">
        <p className="text-lg">{t(`content.${code}.summary`)}</p>
        <div className="flex gap-3 rounded-sm bg-primary-soft p-4">
          <UserCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
          <div>
            <h3 className="text-sm font-semibold">{t("suitable")}</h3>
            <p className="mt-1 text-sm text-muted">{t(`content.${code}.suitable`)}</p>
          </div>
        </div>
        <div>
          <h3 className="font-semibold">{t("objectives")}</h3>
          <ul className="mt-3 flex flex-col gap-2.5">
            {([1, 2, 3] as const).map((number) => (
              <li key={number} className="flex gap-3 text-sm">
                <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                {t(`content.${code}.objectives.${number}`)}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div>
        <h3 className="font-semibold">{t("skills")}</h3>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {skills.map(({ key, icon: Icon }) => (
            <li
              key={key}
              className="group rounded-sm border border-border p-4 transition-colors duration-300 hover:border-primary/40 hover:bg-primary-soft/40"
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-primary">
                <Icon aria-hidden className="size-4" />
                {t(`skillNames.${key}`)}
              </span>
              <p className="mt-1.5 text-sm text-muted">{t(`content.${code}.skills.${key}`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
