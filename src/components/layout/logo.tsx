import { useTranslations } from "next-intl";
import Image from "next/image";
import logoFlags from "@/assets/brand/logo-flags.png";
import logo from "@/assets/brand/logo.png";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

type LogoProps = {
  /** On dark surfaces: the dark lettering then needs a white plate. */
  inverted?: boolean;
  /** Height of the image. The width follows. */
  heightClassName?: string;
};

export function Logo({ inverted = false, heightClassName = "h-14" }: LogoProps) {
  const t = useTranslations("Brand");

  return (
    <Link
      href="/"
      className={cn(
        "inline-flex shrink-0 rounded-sm compact:py-2",
        inverted && "bg-white p-1.5 focus-visible:outline-white",
      )}
    >
      <Image
        src={logo}
        alt={t("logo")}
        sizes="200px"
        loading="eager"
        className={cn("w-auto compact:hidden", heightClassName)}
      />
      {/* The lettering would be unreadable in the icon-only sidebar. */}
      <Image
        src={logoFlags}
        alt={t("logo")}
        sizes="56px"
        className="hidden h-auto w-14 compact:block"
      />
    </Link>
  );
}
