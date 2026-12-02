import { requireRole } from "@/lib/auth-helpers"
import { prisma } from "@/lib/prisma"
import { defaultPaymentSettings } from "@/lib/site-config"
import { StorageError, deleteUpload, saveUpload } from "@/lib/storage"

export async function POST(req: Request) {
  const guard = await requireRole("admin")
  if ("response" in guard) return guard.response

  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return Response.json({ error: "Form tidak valid." }, { status: 400 })
  }

  const file = form.get("file")
  if (!(file instanceof File)) {
    return Response.json({ error: "Gambar QRIS wajib diunggah." }, { status: 400 })
  }

  let upload
  try {
    upload = await saveUpload(file, { kind: "qris" })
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
