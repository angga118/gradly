/**
 * Aturan uang program — konstanta murni, aman dipakai di server maupun client.
 * Sumber tunggal: jangan tulis ulang literalnya di modul lain.
 */

/** Kontribusi klien reguler ke dana subsidi (5% dari harga paket). */
export const CONTRIBUTION_RATE = 0.05

/** Komisi platform atas pendapatan fotografer (10%). */
export const PLATFORM_FEE = 0.1

/** Batas harga dasar paket yang boleh ikut program subsidi. */
export const SUBSIDY_MAX_PACKAGE_PRICE = 250_000
export const SUBSIDY_RATE = 0.4
export const SUBSIDY_CAP = 80_000

/** Target pendanaan program subsidi. */
export const SUBSIDY_TARGET = 60_000_000

/** Kontribusi subsidi dari satu harga paket reguler. */
export function contributionFor(price: number): number {
  return Math.round(price * CONTRIBUTION_RATE)
}

export function subsidyFor(basePrice: number): number {
  return Math.min(Math.round(basePrice * SUBSIDY_RATE), SUBSIDY_CAP)
}

/** Pendapatan fotografer setelah komisi platform. */
export function photographerNet(price: number): number {
  return price - platformFeeFor(price)
}

export function platformFeeFor(price: number): number {
  return Math.round(price * PLATFORM_FEE)
}
