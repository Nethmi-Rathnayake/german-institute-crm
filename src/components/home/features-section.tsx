import { GraduationCap, Headset, TrendingUp, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { FeatureCard } from "./feature-card";

export const features = [
  { key: "levels", icon: GraduationCap },
  { key: "progress", icon: TrendingUp },
  { key: "flexible", icon: Users },
  { key: "support", icon: Headset },
] as const;

export function FeaturesSection() {
  const t = useTranslations("Home.features");

  return (
    <section className="border-b border-border bg-surface">
      <h2 className="sr-only">{t("heading")}</h2>
      <ul className="mx-auto grid max-w-7xl gap-3 px-4 py-8 sm:grid-cols-2 sm:gap-4 sm:px-6 lg:grid-cols-4 lg:py-10">
        {features.map(({ key, icon }, index) => (
          <li key={key}>
            <FeatureCard
              icon={icon}
              title={t(`${key}.title`)}
              description={t(`${key}.description`)}
              delay={index * 90}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
