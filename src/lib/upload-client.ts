"use client"

import { upload } from "@vercel/blob/client"
import type { UploadKind } from "./storage"

const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "application/pdf": "pdf",
}

let available: Promise<boolean> | null = null

/** Probe sekali per sesi: hanya driver `blob` yang menerima upload langsung. */
async function directAvailable(): Promise<boolean> {
  available ??= fetch("/api/blob/upload")
    .then((res) => (res.ok ? res.json() : null))
    .then((data: { direct?: boolean } | null) => Boolean(data?.direct))
    .catch(() => false)
  const ok = await available
  // Jangan kunci kegagalan sesaat (mis. belum login) untuk seluruh sesi.
  if (!ok) available = null
  return ok
}

/**
 * Unggah berkas dari browser langsung ke Vercel Blob, lewati batas 4,5 MB body
 * fungsi server. `null` = tidak tersedia; pemanggil pakai jalur multipart.
 */
export async function uploadDirect(file: File, kind: UploadKind): Promise<string | null> {
  if (!(await directAvailable())) return null

  const key = `${crypto.randomUUID()}.${EXT_BY_TYPE[file.type] ?? "bin"}`
  const blob = await upload(key, file, {
    access: "private",
    contentType: file.type,
    multipart: file.size > 8 * 1024 * 1024,
    handleUploadUrl: "/api/blob/upload",
    clientPayload: JSON.stringify({ kind }),
  })
  return blob.pathname
}
