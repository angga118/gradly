import { StorageError } from "@/lib/storage"

export type UploadInput = {
  /** Inline multipart file (small uploads below the platform body cap). */
  file: File | null
  /** Blob key from a browser → Blob upload. */
  key: string | null
  /** Original filename sent alongside the key. */
  name?: string
  /** Any other field, read from the multipart form or the JSON body. */
  field: (name: string) => unknown
}

/**
 * One reader for both upload transports: multipart `file` or `{ key, name }`
 * JSON after the browser uploaded straight to Blob. Validation stays in the
 * route, so fields are checked before a blob is adopted.
 */
export async function readUploadInput(req: Request): Promise<UploadInput> {
  if ((req.headers.get("content-type") ?? "").includes("application/json")) {
    const body = await req.json().catch(() => null)
    if (!body || typeof body !== "object") {
      throw new StorageError("Form tidak valid.", "storage_error")
    }
    const data = body as Record<string, unknown>
    return {
      file: null,
      key: typeof data.key === "string" && data.key ? data.key : null,
      name: typeof data.name === "string" ? data.name : undefined,
      field: (name) => data[name],
    }
  }

  const form = await req.formData().catch(() => null)
  if (!form) throw new StorageError("Form tidak valid.", "storage_error")
  const file = form.get("file")
  return {
    file: file instanceof File ? file : null,
    key: null,
    field: (name) => form.get(name),
  }
}
