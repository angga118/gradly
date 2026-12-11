import { connection } from "next/server"
import { requireRole } from "@/lib/auth-helpers"
import { prisma } from "@/lib/prisma"
import { serializePortfolio } from "@/lib/serializers"
import { StorageError, deleteUpload, resolveUpload } from "@/lib/storage"
import { readUploadInput } from "@/lib/upload-request"
import { portfolioSchema } from "@/lib/validators"

export async function GET() {
  await connection()
  const rows = await prisma.portfolioItem.findMany({
    orderBy: { shotDate: "desc" },
  })
  return Response.json({ portfolio: rows.map(serializePortfolio) })
}

const optional = (v: unknown): string | undefined =>
  typeof v === "string" && v.length > 0 ? v : undefined

/** POST — fotografer adds a portfolio item with its image. */
export async function POST(req: Request) {
  const guard = await requireRole("fotografer")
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

  const parsed = portfolioSchema.safeParse({
    title: input.field("title"),
    packageName: optional(input.field("packageName")),
    clientName: optional(input.field("clientName")),
    location: optional(input.field("location")),
    shotDate: input.field("shotDate"),
    tone: optional(input.field("tone")),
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
    upload = await resolveUpload(input.file, input.key, "portfolio", input.name)
  } catch (err) {
    if (err instanceof StorageError) {
      return Response.json({ error: err.message }, { status: 400 })
    }
    throw err
  }

  let item
  try {
    item = await prisma.portfolioItem.create({
      data: {
        photographerId: guard.user.id,
        title: data.title,
        packageName: data.packageName ?? "",
        clientName: data.clientName ?? "",
        location: data.location ?? "",
        shotDate: data.shotDate,
        tone: data.tone ?? "sage",
        fileKey: upload.key,
      },
    })
  } catch (err) {
    // honey: file precedes DB write — unlink it so a failed insert leaves no orphan.
    await deleteUpload(upload.key)
    throw err
  }

  return Response.json({ portfolio: serializePortfolio(item) }, { status: 201 })
}
