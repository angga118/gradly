import { handleUpload, type HandleUploadBody } from "@vercel/blob/client"
import { requireUser } from "@/lib/auth-helpers"
import { directUploads, isUploadKind, isValidKey, uploadRules } from "@/lib/storage"

/**
 * GET — apakah browser boleh upload langsung ke Blob. Hanya driver `blob`
 * dengan token; driver lain tetap memakai multipart.
 */
export async function GET() {
  const guard = await requireUser()
  if ("response" in guard) return guard.response
  return Response.json({ direct: directUploads })
}

/**
 * POST — menerbitkan token klien supaya browser mengunggah berkas langsung ke
 * Vercel Blob. Ini yang membuat upload > 4,5 MB tidak kena batas body fungsi.
 */
export async function POST(req: Request) {
  const guard = await requireUser()
  if ("response" in guard) return guard.response
  if (!directUploads) {
    return Response.json({ error: "Upload langsung tidak aktif." }, { status: 501 })
  }

  const body = (await req.json().catch(() => null)) as HandleUploadBody | null
  if (!body) {
    return Response.json({ error: "Permintaan tidak valid." }, { status: 400 })
  }

  try {
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if (!isValidKey(pathname)) throw new Error("Nama berkas tidak valid.")

        let kind: unknown
        try {
          kind = JSON.parse(clientPayload ?? "{}")?.kind
        } catch {
          kind = undefined
        }
        if (!isUploadKind(kind)) throw new Error("Jenis berkas tidak dikenal.")

        const rules = uploadRules(kind)
        return {
          allowedContentTypes: [...rules.types],
          maximumSizeInBytes: rules.max,
          addRandomSuffix: false,
          allowOverwrite: false,
        }
      },
    })
    return Response.json(result)
  } catch (err) {
    return Response.json({ error: (err as Error).message }, { status: 400 })
  }
}
