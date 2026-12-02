import type { Prisma } from "@/generated/prisma/client"
import { photographerNet, platformFeeFor, subsidyFor } from "@/lib/rules"

/**
 * Recognize revenue at settlement: write the booking's ledger entries once the
 * booking is Confirmed AND its payment proof is verified. Idempotent — a
 * booking has at most one ledger entry. Returns true if an entry was created.
 */
export async function settleBooking(
  tx: Prisma.TransactionClient,
  bookingId: string,
): Promise<boolean> {
  const booking = await tx.booking.findUnique({
    where: { id: bookingId },
    include: { payment: true, package: { select: { name: true } } },
  })
  if (!booking) return false
  if (booking.status !== "Confirmed" || booking.payment?.verifiedAt == null) return false

  const existing = await tx.ledgerEntry.findFirst({ where: { bookingId } })
  if (existing) return false

  const subsidized = booking.subsidized
  if (subsidized) {
    await tx.ledgerEntry.createMany({
      data: [
        { bookingId, type: "payout", amount: photographerNet(booking.price), label: `Pendapatan sesi · ${booking.package.name}` },
        { bookingId, type: "fee", amount: platformFeeFor(booking.price), label: `Komisi Gradly 10% · ${booking.package.name}` },
        { bookingId, type: "subsidy", amount: subsidyFor(booking.price), label: `Subsidi klien · ${booking.package.name}` },
      ],
    })
    return true
  }

  await tx.ledgerEntry.createMany({
    data: [
      {
        bookingId,
        type: "payout",
        amount: photographerNet(booking.price),
        label: `Pendapatan sesi · ${booking.package.name}`,
      },
      {
        bookingId,
        type: "contribution",
        amount: booking.contribution,
        label: `Kontribusi subsidi 5% · ${booking.package.name}`,
      },
      {
        bookingId,
        type: "fee",
        amount: platformFeeFor(booking.price),
        label: `Komisi Gradly 10% · ${booking.package.name}`,
      },
    ],
  })
  return true
}
