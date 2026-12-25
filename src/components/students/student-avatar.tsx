import { cn } from "@/lib/cn";
import { getInitials } from "@/lib/initials";

type StudentAvatarProps = {
  name: string;
  large?: boolean;
  /** Address of the student's photo. Without one, the initials stand in. */
  photoSrc?: string;
};

export function StudentAvatar({ name, large = false, photoSrc }: StudentAvatarProps) {
  if (photoSrc) {
    return (
      // A signed storage link behind a redirect, which next/image cannot optimise.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoSrc}
        alt=""
        className={cn(
          "shrink-0 rounded-sm bg-white object-cover",
          large ? "size-16" : "size-9",
        )}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-sm font-semibold",
        large
          ? "size-16 bg-white text-xl text-navy"
          : "size-9 bg-primary-soft text-sm text-primary",
      )}
    >
      {getInitials(name)}
    </span>
  );
}
