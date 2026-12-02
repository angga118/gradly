"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useGradly } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";
import { PasswordInput } from "@/components/ui/password-input";
import { AuthShell } from "./auth-shell";
import { roleHome } from "@/lib/role-home";

export function MasukForm() {
  const router = useRouter();
  const { login, session, testimonials } = useGradly();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");
  const next = rawNext?.startsWith("/") && !rawNext.startsWith("//") && !rawNext.includes("\\")
    ? rawNext
    : null;

  const quote = testimonials[0]
    ? { text: testimonials[0].message, name: testimonials[0].clientName }
    : undefined;

  // Sudah masuk (mis. buka /masuk lagi atau baru selesai login) → langsung ke
  // tujuan: `next` kalau ada, kalau tidak beranda sesuai peran. Tidak berhenti di form.
  useEffect(() => {
    if (session) router.replace(destinationForRole(next, session.role));
  }, [session, next, router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Email dan kata sandi wajib diisi.");
      return;
    }
    setSubmitting(true);
    const res = await login(email, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? "Gagal masuk. Coba lagi.");
      return;
    }
    window.location.replace(destinationForRole(next, res.role ?? "user"));
  }

  return (
    <AuthShell quote={quote}>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink/50">
          Masuk
        </p>
        <h1 className="mt-2 font-serif text-3xl leading-tight sm:text-4xl">
          Selamat datang kembali
        </h1>
        <p className="mt-2 text-sm text-ink/65">
          Masuk untuk memesan paket, melacak booking, atau mengelola portalmu.
        </p>

        {next ? (
          <div className="mt-5 flex items-start gap-2 rounded-2xl bg-sky/50 p-3.5 text-xs text-ink/70">
            <Icon name="info" size={16} className="mt-0.5 shrink-0" />
            Kamu akan diarahkan kembali ke halaman sebelumnya setelah masuk.
          </div>
        ) : null}

        <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-danger/20 bg-danger-soft/70 p-3.5 text-sm text-danger"
            >
              <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
              {error}
            </div>
          ) : null}

          <Field label="Email" required htmlFor="email">
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(null);
              }}
              placeholder="nama@email.com"
            />
          </Field>

          <Field
            label="Kata sandi"
            required
            htmlFor="password"
            hint="Lupa kata sandi? Hubungi admin lewat halaman bantuan."
          >
            <PasswordInput
              id="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(null);
              }}
              placeholder="••••••••"
            />
          </Field>

          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? "Memproses…" : "Masuk"}
            <Icon name="arrowRight" size={18} />
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-ink/65">
          Sudah punya akun?{" "}
          <Link
            href="/daftar"
            className="font-medium text-ink underline underline-offset-4 hover:text-ink-soft"
          >
            Daftar di sini
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

function destinationForRole(next: string | null, role: "user" | "fotografer" | "admin") {
  if (next?.startsWith("/admin") && role !== "admin") return roleHome(role);
  if (next?.startsWith("/fotografer") && role === "user") return roleHome(role);
  return next ?? roleHome(role);
}
