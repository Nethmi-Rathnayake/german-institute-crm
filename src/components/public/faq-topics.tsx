"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Topic = { id: string; title: string; icon: ReactNode };

/** Topic links that colour the one being read or clicked. */
export function FaqTopics({ topics, label }: { topics: Topic[]; label: string }) {
  const [active, setActive] = useState(topics[0]?.id);

  useEffect(() => {
    const update = () => {
      // The last section whose top has passed a line a third of the way down.
      const line = window.innerHeight / 3;
      let current = topics[0]?.id;
      for (const { id } of topics) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [topics]);

  return (
    <ul className="mt-3 flex flex-wrap gap-2 lg:flex-col lg:gap-1" aria-label={label}>
      {topics.map(({ id, title, icon }) => {
        const isActive = id === active;
        return (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={isActive ? "true" : undefined}
              onClick={() => setActive(id)}
              className={cn(
                "flex items-center gap-2 rounded-sm border px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "border-primary bg-primary text-white [&_svg]:text-white"
                  : "border-border bg-surface hover:border-primary hover:text-primary lg:border-transparent lg:bg-transparent lg:hover:bg-surface",
              )}
            >
              {icon}
              {title}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
