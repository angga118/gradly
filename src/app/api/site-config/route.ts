import { requireRole } from "@/lib/auth-helpers"
import { prisma } from "@/lib/prisma"
import { defaultPaymentSettings } from "@/lib/site-config"
import { z } from "zod"

const schema = z.object({
  paymentBankName: z.string().trim().min(1).max(100),
  paymentBankAccount: z.string().trim().min(1).max(50),
  paymentAccountHolder: z.string().trim().min(1).max(100),
})

export async function GET() {
  const settings = await prisma.siteConfig.findUnique({ where: { id: "global" } })
  return Response.json({ settings: settings ?? defaultPaymentSettings })
}

export async function PATCH(req: Request) {
  const guard = await requireRole("admin")
  if ("response" in guard) return guard.response

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: "Body tidak valid." }, { status: 400 })
  }

  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid." }, { status: 400 })
  }

  const settings = await prisma.siteConfig.upsert({
    where: { id: "global" },
    create: { id: "global", ...parsed.data },
    update: parsed.data,
  })
  return Response.json({ settings })
}
