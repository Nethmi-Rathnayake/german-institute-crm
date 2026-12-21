import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { socialAccounts, type SocialNetwork } from "@/config/social";

// Lucide no longer ships brand icons, so these are drawn in its outline style.
const icons: Record<SocialNetwork, ReactNode> = {
  facebook: (
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  ),
  youtube: (
    <>
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3z" />
    </>
  ),
  linkedin: (
    <>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </>
  ),
  instagram: (
    <>
      <rect width="20" height="20" x="2" y="2" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17.5 6.5h.01" />
    </>
  ),
};

const boxClasses =
  "flex size-10 items-center justify-center rounded-sm border border-white/30";

export function SocialLinks() {
  const t = useTranslations("Layout");

  return (
    <ul className="flex flex-wrap gap-2">
      {socialAccounts.map(({ network, name, href }) => {
        const icon = (
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-5"
          >
            {icons[network]}
          </svg>
        );
        const label = href ? name : t("comingSoon", { name });

        return (
          <li key={network}>
            {href ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className={`${boxClasses} transition-colors hover:bg-white/10 focus-visible:outline-white`}
              >
                {icon}
              </a>
            ) : (
              <span role="img" aria-label={label} title={label} className={boxClasses}>
                {icon}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
