import type { ReactNode } from "react";
import { rupiah } from "@/lib/format";

export function PriceBreakdown({
  price,
  total,
  subsidyApplies,
  nominalSubsidy = 0,
  note,
}: {
  price: number;
  total: number;
  subsidyApplies: boolean;
  nominalSubsidy?: number;
  note?: ReactNode;
}) {
  return (
    <dl className="space-y-3 text-sm">
      <div className="flex items-baseline justify-between gap-4">
        <dt className="text-ink/65">Harga dasar</dt>
        <dd className="font-medium">{rupiah(price)}</dd>
      </div>
      {subsidyApplies ? (
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-ink/65">Subsidi program</dt>
          <dd className="font-medium text-success">−{rupiah(nominalSubsidy)}</dd>
        </div>
      ) : null}
      <div className="h-px bg-ink/10" />
      <div className="flex items-baseline justify-between gap-4">
        <dt className="font-medium">Total bayar</dt>
        <dd className="font-serif text-2xl">{rupiah(total)}</dd>
      </div>
      {note ? <p className="text-xs text-ink/55">{note}</p> : null}
    </dl>
  );
}
