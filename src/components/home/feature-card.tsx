import type { LucideIcon } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";

/** A feature with a slanted icon tile, as on the homepage. */
export function FeatureCard({
  icon: Icon,
  title,
  description,
  delay = 0,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Milliseconds, to stagger neighbouring cards. */
  delay?: number;
}) {
  return (
    <Reveal delay={delay} className="h-full">
      <div className="group relative flex h-full items-start gap-4 overflow-hidden rounded-md border border-border bg-surface p-4 transition duration-300 ease-smooth hover:border-primary/40 hover:shadow-md sm:p-5">
        {/* Slanted like the stripe of the hero. */}
        <span className="flex size-12 shrink-0 items-center justify-center bg-primary-soft text-primary transition-colors duration-300 [clip-path:polygon(14%_0,100%_0,86%_100%,0_100%)] group-hover:bg-primary group-hover:text-white">
          <Icon aria-hidden className="size-6" strokeWidth={1.75} />
        </span>
        <div className="min-w-0">
          <h3 className="font-semibold">{title}</h3>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
        <span
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-0.75 origin-left scale-x-0 bg-primary transition-transform duration-500 ease-smooth group-hover:scale-x-100"
        />
      </div>
    </Reveal>
  );
}
