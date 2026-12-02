import type { Package } from "@/lib/types";
import { contributionFor, subsidyFor, SUBSIDY_MAX_PACKAGE_PRICE } from "@/lib/rules";

/** Kontribusi subsidi dari klien reguler (sumber tunggal: src/lib/rules.ts). */
export { CONTRIBUTION_RATE } from "@/lib/rules";

/**
 * Hitung harga satu paket untuk draft booking.
 * Salinan logika yang dipakai `createBooking` di store agar angka di UI
 * konsisten dengan angka yang tersimpan.
 */
export function computePricing(pkg: Package | undefined, useSubsidy: boolean) {
  const subsidyApplies = Boolean(useSubsidy && pkg?.subsidyEnabled && !pkg.kipkOnly && pkg.basePrice <= SUBSIDY_MAX_PACKAGE_PRICE);
  const basePrice = pkg?.basePrice ?? 0;
  const price = subsidyApplies ? basePrice - subsidyFor(basePrice) : basePrice;
  const contribution = subsidyApplies ? 0 : contributionFor(price);
  return { price: basePrice, contribution, total: subsidyApplies ? price : price + contribution, subsidyApplies, nominalSubsidy: subsidyApplies ? subsidyFor(basePrice) : 0 };
}

/** Tombol harga subsidi aktif hanya jika verifikasi berlaku DAN paket punya harga subsidi. */
export function canUseSubsidy(
  pkg: Package | undefined,
  subsidyValidUntil?: string | null,
) {
  return Boolean(subsidyValidUntil && subsidyValidUntil >= new Date().toISOString().slice(0, 10)) && Boolean(pkg?.subsidyEnabled && !pkg.kipkOnly && pkg.basePrice <= SUBSIDY_MAX_PACKAGE_PRICE);
}
