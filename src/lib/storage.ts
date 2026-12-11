import { randomUUID } from "node:crypto"
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises"
import { join, resolve, sep } from "node:path"
import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { del, get, head, put } from "@vercel/blob"

export type StoredFile = { key: string; name: string; sizeKb: number }

/** Typed rejection raised for invalid uploads and storage failures. */
export class StorageError extends Error {
  constructor(
    message: string,
    readonly code: "unsupported_type" | "too_large" | "empty" | "storage_error",
  ) {
    super(message)
    this.name = "StorageError"
  }
}

const MB = 1024 * 1024
const LIMITS = {
  doc: { max: 5 * MB, types: ["image/jpeg", "image/png", "application/pdf"] },
  qris: { max: 5 * MB, types: ["image/jpeg", "image/png"] },
  portfolio: { max: 100 * MB, types: ["image/jpeg", "image/png"] },
} as const

export type UploadKind = keyof typeof LIMITS

/** Size/type rules for a kind. The browser token route enforces the same ones. */
export function uploadRules(kind: UploadKind) {
  return LIMITS[kind]
}

export function isUploadKind(value: unknown): value is UploadKind {
  return value === "doc" || value === "qris" || value === "portfolio"
}

const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "application/pdf": "pdf",
}

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  pdf: "application/pdf",
}

/** Only charset-randomUUID + extension keys are ever written, so reject anything else. */
const SAFE_KEY = /^[A-Za-z0-9._-]+$/

// Server-only: the service-role key must never reach a client bundle.
let client: SupabaseClient | null = null

function privateBucket() {
  if (!client) {
    const url = process.env.SUPABASE_URL
    const serviceKey =
      process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !serviceKey) {
      throw new StorageError(
        "Supabase Storage belum dikonfigurasi.",
        "storage_error",
      )
    }
    client = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  }
  return client.storage.from(process.env.SUPABASE_BUCKET || "gradly-private")
}

export function isValidKey(key: string): boolean {
  return SAFE_KEY.test(key) && !key.includes("..")
}

/**
 * Pilih backend penyimpanan:
 * - `local` → `./storage/private` (dev tanpa layanan eksternal, gitignored)
 * - `blob`  → Vercel Blob privat (otomatis bila `BLOB_READ_WRITE_TOKEN` ada)
 * - `supabase` → bucket privat Supabase (default lama)
 */
type Driver = "local" | "blob" | "supabase"
const configured = process.env.STORAGE_DRIVER
const driver: Driver =
  configured === "local" || configured === "blob" || configured === "supabase"
    ? configured
    : process.env.BLOB_READ_WRITE_TOKEN
      ? "blob"
      : "supabase"
const LOCAL_DIR = resolve(process.cwd(), "storage", "private")

/**
 * Browser → Blob uploads bypass Vercel's 4,5 MB request-body cap, so they only
 * make sense on the `blob` driver with a token. Other drivers keep multipart.
 */
export const directUploads =
  driver === "blob" && Boolean(process.env.BLOB_READ_WRITE_TOKEN)

function localPath(key: string): string | null {
  if (!isValidKey(key)) return null
  const path = resolve(LOCAL_DIR, key)
  return path.startsWith(LOCAL_DIR + sep) ? path : null
}

function toArrayBuffer(bytes: Buffer): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
}

/** Supabase reports network failures as "fetch failed" — usually a dead project or a wrong URL. */
function storageFailure(action: string, message: string): StorageError {
  const unreachable = /fetch failed|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN/i.test(message)
  return new StorageError(
    unreachable
      ? "Penyimpanan berkas tidak dapat dihubungi. Periksa konfigurasi storage (SUPABASE_URL / BLOB_READ_WRITE_TOKEN)."
      : `Gagal ${action}: ${message}`,
    "storage_error",
  )
}

export async function saveUpload(
  file: File,
  opts: { kind: keyof typeof LIMITS },
): Promise<StoredFile> {
  const rules = LIMITS[opts.kind]
  const allowed: readonly string[] = rules.types

  if (file.size === 0) {
    throw new StorageError("Berkas kosong.", "empty")
  }
  if (!allowed.includes(file.type)) {
    throw new StorageError("Tipe berkas tidak didukung.", "unsupported_type")
  }
  if (file.size > rules.max) {
    throw new StorageError(
      `Ukuran berkas melebihi ${rules.max / MB} MB.`,
      "too_large",
    )
  }

  const ext = EXT_BY_TYPE[file.type] ?? "bin"
  const key = `${randomUUID()}.${ext}`
  const bytes = Buffer.from(await file.arrayBuffer())

  if (driver === "local") {
    try {
      await mkdir(LOCAL_DIR, { recursive: true })
      await writeFile(join(LOCAL_DIR, key), bytes)
    } catch (err) {
      throw storageFailure("menyimpan berkas", (err as Error).message)
    }
    return {
      key,
      name: file.name,
      sizeKb: Math.max(1, Math.ceil(file.size / 1024)),
    }
  }

  if (driver === "blob") {
    try {
      await put(key, bytes, { access: "private", contentType: file.type, addRandomSuffix: false })
    } catch (err) {
      throw storageFailure("menyimpan berkas", (err as Error).message)
    }
    return {
      key,
      name: file.name,
      sizeKb: Math.max(1, Math.ceil(file.size / 1024)),
    }
  }

  const { error } = await privateBucket().upload(key, bytes, {
    contentType: file.type,
    upsert: false,
  })
  if (error) {
    throw storageFailure("menyimpan berkas", error.message)
  }

  return {
    key,
    name: file.name,
    sizeKb: Math.max(1, Math.ceil(file.size / 1024)),
  }
}

/**
 * Adopts a blob the browser uploaded straight to Vercel Blob. The client only
 * sends the key, so size and type are re-checked against `head()` before the
 * DB ever points at it.
 */
export async function adoptUpload(
  key: string,
  kind: UploadKind,
  name?: string,
): Promise<StoredFile> {
  const rules = LIMITS[kind]
  if (!isValidKey(key)) {
    throw new StorageError("Berkas tidak valid.", "storage_error")
  }

  let info
  try {
    info = await head(key)
  } catch (err) {
    const message = (err as Error).message ?? ""
    if (/not.?found|404/i.test(message)) {
      throw new StorageError("Berkas tidak ditemukan. Unggah ulang.", "storage_error")
    }
    throw storageFailure("membaca berkas", message)
  }

  // Rejecting here must not leave an orphan blob behind.
  const reject = async (message: string, code: StorageError["code"]): Promise<never> => {
    await deleteUpload(key).catch(() => {})
    throw new StorageError(message, code)
  }

  if (!(rules.types as readonly string[]).includes(info.contentType)) {
    await reject("Tipe berkas tidak didukung.", "unsupported_type")
  }
  if (info.size > rules.max) {
    await reject(`Ukuran berkas melebihi ${rules.max / MB} MB.`, "too_large")
  }
  if (info.size === 0) await reject("Berkas kosong.", "empty")

  const base = (name ?? "").split(/[\\/]/).pop()?.trim() ?? ""
  return {
    key,
    name: (base || key).slice(0, 120),
    sizeKb: Math.max(1, Math.ceil(info.size / 1024)),
  }
}

/** A request carries either an inline multipart `file` or a direct-upload `key`. */
export async function resolveUpload(
  file: File | null,
  key: string | null,
  kind: UploadKind,
  name?: string,
): Promise<StoredFile> {
  if (key) return adoptUpload(key, kind, name)
  if (file) return saveUpload(file, { kind })
  throw new StorageError("Berkas wajib diunggah.", "empty")
}

export async function readUpload(
  key: string,
): Promise<{ data: ArrayBuffer; size: number; contentType: string } | null> {
  if (driver === "local") {
    const path = localPath(key)
    if (!path) return null
    try {
      const bytes = await readFile(/* turbopackIgnore: true */ path)
      const ext = key.split(".").pop()?.toLowerCase() ?? ""
      return {
        data: toArrayBuffer(bytes),
        size: bytes.byteLength,
        contentType: MIME_BY_EXT[ext] || "application/octet-stream",
      }
    } catch {
      return null
    }
  }

  if (driver === "blob") {
    if (!isValidKey(key)) return null
    try {
      const result = await get(key, { access: "private" })
      if (!result || result.statusCode !== 200) return null
      const bytes = Buffer.from(await new Response(result.stream).arrayBuffer())
      return {
        data: toArrayBuffer(bytes),
        size: bytes.byteLength,
        contentType: MIME_BY_EXT[key.split(".").pop()?.toLowerCase() ?? ""] || result.blob.contentType,
      }
    } catch (err) {
      throw storageFailure("membaca berkas", (err as Error).message)
    }
  }

  if (!isValidKey(key)) return null

  const { data, error } = await privateBucket().download(key)
  if (error) {
    throw storageFailure("membaca berkas", error.message)
  }
  if (!data) return null

  const bytes = await data.arrayBuffer()
  const ext = key.split(".").pop()?.toLowerCase() ?? ""
  return {
    data: bytes,
    size: bytes.byteLength,
    contentType: MIME_BY_EXT[ext] || data.type || "application/octet-stream",
  }
}

export async function deleteUpload(key: string): Promise<void> {
  if (driver === "local") {
    const path = localPath(key)
    if (!path) return
    await unlink(path).catch(() => {
      /* already gone — idempotent */
    })
    return
  }

  if (driver === "blob") {
    if (!isValidKey(key)) return
    try {
      await del(key)
    } catch (err) {
      throw storageFailure("menghapus berkas", (err as Error).message)
    }
    return
  }

  if (!isValidKey(key)) return

  const { error } = await privateBucket().remove([key])
  if (error) {
    throw storageFailure("menghapus berkas", error.message)
  }
}
