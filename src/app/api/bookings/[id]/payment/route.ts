import { requireUser } from "@/lib/auth-helpers"
import { prisma } from "@/lib/prisma"
import { serializeBooking } from "@/lib/serializers"
import { StorageError, deleteUpload, resolveUpload } from "@/lib/storage"
import { readUploadInput } from "@/lib/upload-request"

const bookingInclude = {
  photographer: { select: { name: true } },
  package: { select: { name: true } },
  payment: { include: { verifiedBy: { select: { name: true } } } },
} as const

/** POST — owner uploads a payment proof for their booking. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireUser()
  if ("response" in guard) return guard.response

  const { id } = await params

  const booking = await prisma.booking.findUnique({ where: { id } })
  if (!booking) {
    return Response.json({ error: "Booking tidak ditemukan." }, { status: 404 })
  }
  if (booking.userId !== guard.user.id) {
    return Response.json({ error: "Forbidden" }, { status: 403 })
  }

  let upload
  try {
    const input = await readUploadInput(req)
    upload = await resolveUpload(input.file, input.key, "doc", input.name)
  } catch (err) {
    if (err instanceof StorageError) {
      return Response.json({ error: err.message }, { status: 400 })
    }
    throw err
  }

  // honey: read the old proof first so a successful replace can unlink it;
  // a failed upsert unlinks the new file instead (DB is source of truth).
  const previous = await prisma.paymentProof.findUnique({
    where: { bookingId: id },
    select: { fileKey: true },
  })

  try {
    await prisma.paymentProof.upsert({
      where: { bookingId: id },
      create: { bookingId: id, fileKey: upload.key, name: upload.name, sizeKb: upload.sizeKb },
      // Re-upload replaces the proof and clears any earlier verification.
      update: {
        fileKey: upload.key,
        name: upload.name,
        sizeKb: upload.sizeKb,
        uploadedAt: new Date(),
        verifiedById: null,
        verifiedAt: null,
      },
    })
  } catch (err) {
    await deleteUpload(upload.key)
    throw err
  }

  if (previous && previous.fileKey !== upload.key) await deleteUpload(previous.fileKey)

  const updated = await prisma.booking.findUniqueOrThrow({
    where: { id },
    include: bookingInclude,
  })

  return Response.json({ booking: serializeBooking(updated) })
}
