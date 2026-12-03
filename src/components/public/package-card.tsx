"use client";

import Link from "next/link";
import { useGradly } from "@/lib/store";
import { coverForPhotographer } from "@/lib/seed-media";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icons";
import { PhotoTile } from "@/components/public/photo-tile";
import { cn } from "@/lib/cn";
import { rupiah } from "@/lib/format";
import { contributionFor, SUBSIDY_MAX_PACKAGE_PRICE } from "@/lib/rules";
import type { Package } from "@/lib/types";

/**
 * Kartu paket untuk katalog publik menampilkan harga reguler final.
 */
export function PackageCard({
  pkg,
  className,
}: {
  pkg: Package;
  className?: string;
}) {
  const { userById, portfolio } = useGradly();
  const photographer = userById(pkg.photographerId);
  const hasSubsidy = pkg.subsidyEnabled && !pkg.kipkOnly && pkg.basePrice <= SUBSIDY_MAX_PACKAGE_PRICE;
  const popular = Boolean(pkg.popular);
  const coverKey = coverForPhotographer(portfolio, pkg.photographerId);
  const cover = portfolio.find(
    (item) => item.photographerId === pkg.photographerId && item.key === coverKey,
  );

  return (
    <article
      className={cn(
        "group relative flex flex-col rounded-[var(--radius-card)] border bg-white/70 p-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-lift sm:p-6",
        popular ? "border-ink/30 ring-1 ring-ink/15" : "border-ink/10 shadow-soft",
        className,
      )}
    >
      {popular ? (
        <span className="absolute -top-3 left-4 z-10 inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-xs font-medium text-paper shadow-soft sm:left-6">
          <Icon name="sparkles" size={13} />
          Paling dipilih
        </span>
      ) : null}

      <PhotoTile
        fileKey={coverKey}
        alt={`Karya ${cover?.title ?? pkg.name}${photographer ? ` oleh ${photographer.name}` : ""}`}
        tone="sky"
        label={cover?.title ?? pkg.name}
        meta={photographer?.studio ?? "Gradly"}
        className="-m-4 mb-4 aspect-[5/2] rounded-t-[var(--radius-card)] sm:-m-6 sm:mb-6 sm:aspect-[16/9]"
      />

      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <h3 className="font-serif text-xl leading-tight sm:text-2xl">{pkg.name}</h3>
        {hasSubsidy ? <Chip tone="butter">Harga subsidi</Chip> : null}
        {pkg.kipkOnly ? <Chip tone="sage">Khusus penerima KIP-K</Chip> : null}
      </div>

      {photographer ? (
        <Link
          href={`/portofolio/${photographer.id}`}
          className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-ink/55 transition-colors hover:text-ink"
        >
          <Icon name="user" size={13} />
          {photographer.name}
        </Link>
      ) : null}

      <p className="mt-1.5 line-clamp-2 text-sm text-ink/65 sm:mt-2 sm:line-clamp-none">{pkg.description}</p>
      {pkg.duration ? <p className="mt-1 text-xs text-ink/55">Durasi {pkg.duration}</p> : null}

      <div className="mt-4 border-y border-ink/10 py-3 sm:mt-5 sm:py-4">
        <span className="font-serif text-2xl leading-none sm:text-3xl">{rupiah(pkg.basePrice + contributionFor(pkg.basePrice))}</span>
        <p className="mt-1 text-xs text-ink/55 sm:mt-1.5">
          {pkg.kipkOnly
            ? "Khusus penerima KIP-K terverifikasi"
            : hasSubsidy
              ? "Harga reguler sudah termasuk kontribusi program"
              : "Harga final"}
        </p>
      </div>

      <ul className="mt-4 flex-1 space-y-1.5 sm:mt-5 sm:space-y-2.5">
        {pkg.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2.5 text-sm text-ink/80">
            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-sage/70 text-ink">
              <Icon name="check" size={11} />
            </span>
            {feature}
          </li>
        ))}
      </ul>

      <div className="mt-4 sm:mt-6">
        <Button
          href={`/booking?paket=${pkg.id}`}
          variant={popular ? "primary" : "secondary"}
          className="w-full"
        >
          Pesan paket ini
          <Icon name="arrowRight" size={16} />
        </Button>
      </div>
    </article>
  );
}
