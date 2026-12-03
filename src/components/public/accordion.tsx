"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/icons";

export interface FaqItem {
  q: string;
  a: string;
}

/** Accordion tanya-jawab. Satu item terbuka pada satu waktu. */
export function Accordion({
  items,
  defaultOpen = 0,
  className,
}: {
  items: FaqItem[];
  defaultOpen?: number | null;
  className?: string;
}) {
  const [open, setOpen] = useState<number | null>(defaultOpen);
  const base = useId();

  return (
    <div
      className={cn(
        "divide-y divide-ink/10 overflow-hidden rounded-[var(--radius-card)] border border-ink/10 bg-white/60 shadow-soft",
        className,
      )}
    >
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q}>
            <button
              type="button"
              id={`${base}-tombol-${i}`}
              aria-expanded={isOpen}
              aria-controls={`${base}-panel-${i}`}
              onClick={() => setOpen(isOpen ? null : i)}
              className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors hover:bg-ink/[0.035] sm:px-5"
            >
              <span className="font-medium text-ink">{item.q}</span>
              <Icon
                name="chevronDown"
                size={18}
                className={cn(
                  "shrink-0 text-ink/50 transition-transform duration-200",
                  isOpen && "rotate-180",
                )}
              />
            </button>
            <div
              id={`${base}-panel-${i}`}
              role="region"
              aria-labelledby={`${base}-tombol-${i}`}
              inert={!isOpen}
              className={cn(
                "grid transition-all duration-300 ease-out motion-reduce:transition-none",
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
              )}
            >
              <div className="overflow-hidden">
                <p className="px-4 pb-4 text-sm leading-relaxed text-ink/70 sm:px-5 sm:pb-5">
                  {item.a}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
