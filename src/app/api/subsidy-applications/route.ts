import { requireUser } from "@/lib/auth-helpers"
import { nextSubsidyId } from "@/lib/ids"
import { prisma } from "@/lib/prisma"
import { serializeSubsidy } from "@/lib/serializers"
import { StorageError, deleteUpload, resolveUpload } from "@/lib/storage"
import { readUploadInput } from "@/lib/upload-request"
import { subsidySchema } from "@/lib/validators"

const subsidyInclude = {
  user: { select: { name: true } },
  reviewedBy: { select: { name: true } },
} as const

/** GET — role-scoped: user → own applications, admin → all. */
export async function GET() {
  const guard = await requireUser()
  if ("response" in guard) return guard.response

  const where = guard.user.role === "admin" ? {} : { userId: guard.user.id }

  const rows = await prisma.subsidyApplication.findMany({
    where,
    include: subsidyInclude,
    orderBy: { submittedAt: "desc" },
  })

  return Response.json({ subsidyApplications: rows.map(serializeSubsidy) })
}

/** POST — submit a subsidy application with its supporting document. */
export async function POST(req: Request) {
  const guard = await requireUser()
  if ("response" in guard) return guard.response

  let input
  try {
    input = await readUploadInput(req)
  } catch (err) {
    if (err instanceof StorageError) {
      return Response.json({ error: err.message }, { status: 400 })
    }
    throw err
  }

  const parsed = subsidySchema.safeParse({
    docType: input.field("docType"),
    kelurahan: input.field("kelurahan"),
    address: input.field("address"),
  })
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
      { status: 400 },
    )
  }
  const data = parsed.data

  let upload
  try {
    upload = await resolveUpload(input.file, input.key, "doc", input.name)
  } catch (err) {
    if (err instanceof StorageError) {
      return Response.json({ error: err.message }, { status: 400 })
    }
    throw err
  }

  let created
  try {
    created = await prisma.$transaction(async (tx) => {
      // Id direserve di dalam transaksi yang sama, jadi create yang gagal
      // tidak membuat nomor bolong.
      const id = await nextSubsidyId(tx)

      const application = await tx.subsidyApplication.create({
        data: {
          id,
          userId: guard.user.id,
          docType: data.docType,
          docName: upload.name,
          fileKey: upload.key,
          kelurahan: data.kelurahan,
          address: data.address,
          status: "Menunggu review",
        },
        include: subsidyInclude,
      })

      await tx.notification.create({
        data: {
          userId: guard.user.id,
          type: "subsidi",
          title: "Ajuan subsidi diterima",
          body: `${id} sedang ditinjau admin. Hasil dikabari maksimal 1×24 jam kerja.`,
        },
      })

      return application
    })
  } catch (err) {
    // honey: file precedes DB write — unlink it so a failed insert leaves no orphan.
    await deleteUpload(upload.key)
    throw err
  }

  return Response.json({ subsidyApplication: serializeSubsidy(created) }, { status: 201 })
}
