import { useFormatter, useTranslations } from "next-intl";
import Image from "next/image";
import type { ReactNode } from "react";
import brandenburgGate from "@/assets/home/brandenburg-gate.jpg";
import { INSTITUTE_TIME_ZONE } from "@/config/institute";

type WelcomeBannerProps = {
  name: string;
  today: Date;
  /** Shown after the date. */
  children?: ReactNode;
};

export function WelcomeBanner({ name, today, children }: WelcomeBannerProps) {
  const t = useTranslations("Dashboard");
  const format = useFormatter();

  return (
    <div className="relative overflow-hidden rounded-md bg-navy text-white">
      <div className="relative z-10 px-4 py-3 sm:px-5 lg:w-3/4 short:flex short:flex-wrap short:items-center short:gap-x-5 short:py-2">
        <h1 className="text-xl font-bold tracking-tight break-words sm:text-2xl short:text-xl">
          {t("welcome", { name })}
        </h1>
        <div className="flex min-h-7 flex-wrap items-center gap-x-4 text-sm text-white/85">
          <p>{format.dateTime(today, { dateStyle: "full", timeZone: INSTITUTE_TIME_ZONE })}</p>
          {children}
        </div>
      </div>
      <div aria-hidden className="absolute inset-y-0 right-0 hidden w-1/4 lg:block">
        <div className="absolute inset-0 bg-primary [clip-path:polygon(10%_0,22%_0,12%_100%,0_100%)]" />
        <div className="absolute inset-0 [clip-path:polygon(16%_0,100%_0,100%_100%,6%_100%)]">
          <Image
            src={brandenburgGate}
            alt=""
            fill
            loading="eager"
            sizes="25vw"
            className="object-cover object-[50%_25%]"
          />
        </div>
      </div>
    </div>
  );
}
