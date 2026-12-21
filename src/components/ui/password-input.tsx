"use client";

import { Eye, EyeOff, Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useState, type ComponentProps } from "react";
import { Input } from "./input";

/** Password field with a button that shows or hides the text. */
export function PasswordInput(
  props: Omit<ComponentProps<typeof Input>, "type" | "icon" | "className">,
) {
  const t = useTranslations("Auth");
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOff : Eye;

  // Next.js keeps visited pages alive, so hide the password when leaving.
  useLayoutEffect(() => () => setIsVisible(false), []);

  return (
    <div className="relative">
      <Input
        type={isVisible ? "text" : "password"}
        icon={Lock}
        autoCapitalize="none"
        spellCheck={false}
        // Edge adds a reveal button of its own.
        className="pr-12 [&::-ms-reveal]:hidden"
        {...props}
      />
      <button
        type="button"
        aria-label={isVisible ? t("hidePassword") : t("showPassword")}
        aria-controls={props.id}
        onClick={() => setIsVisible(!isVisible)}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-sm text-muted transition-colors hover:text-primary"
      >
        <Icon aria-hidden className="size-5" />
      </button>
    </div>
  );
}
