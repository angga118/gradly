import { requireRole } from "@/lib/auth-helpers"
import { prisma } from "@/lib/prisma"
import { defaultPaymentSettings } from "@/lib/site-config"
import { StorageError, deleteUpload, resolveUpload } from "@/lib/storage"
import { readUploadInput } from "@/lib/upload-request"

export async function POST(req: Request) {
  const guard = await requireRole("admin")
  if ("response" in guard) return guard.response

  let upload
  try {
    const input = await readUploadInput(req)
    upload = await resolveUpload(input.file, input.key, "qris", input.name)
  } catch (err) {
    if (err instanceof StorageError) return Response.json({ error: err.message }, { status: 400 })
    throw err
  }

  const previous = await prisma.siteConfig.findUnique({
    where: { id: "global" },
    select: { qrisImageKey: true },
  })
  let settings
  try {
    settings = await prisma.siteConfig.upsert({
      where: { id: "global" },
      create: { id: "global", ...defaultPaymentSettings, qrisImageKey: upload.key },
      update: { qrisImageKey: upload.key },
    })
  } catch (err) {
    await deleteUpload(upload.key)
    throw err
  }

  if (previous?.qrisImageKey) await deleteUpload(previous.qrisImageKey)
  return Response.json({ settings })
}
