"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";

type Settings = {
  paymentBankName: string;
  paymentBankAccount: string;
  paymentAccountHolder: string;
};

const empty: Settings = { paymentBankName: "", paymentBankAccount: "", paymentAccountHolder: "" };

export default function PengaturanAdmin() {
  const [settings, setSettings] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/site-config", { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Gagal memuat pengaturan.");
        setSettings(data.settings);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Gagal memuat pengaturan."))
      .finally(() => setLoading(false));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch("/api/site-config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal menyimpan pengaturan.");
      setSettings(data.settings);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan pengaturan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="max-w-2xl p-5 sm:p-6">
      <CardHeader title="Rekening pembayaran Gradly" subtitle="Rekening ini ditampilkan kepada klien saat checkout." />
      <form onSubmit={save} className="mt-6 space-y-4">
        {error ? <p role="alert" className="rounded-xl bg-danger-soft/60 px-4 py-3 text-sm text-danger">{error}</p> : null}
        {saved ? <p role="status" className="rounded-xl bg-sage/50 px-4 py-3 text-sm">Pengaturan berhasil disimpan.</p> : null}
        <Field label="Nama bank" required htmlFor="payment-bank" hint="Contoh: BCA, BNI, atau Mandiri.">
          <Input id="payment-bank" required maxLength={100} value={settings.paymentBankName} disabled={loading} onChange={(e) => setSettings({ ...settings, paymentBankName: e.target.value })} />
        </Field>
        <Field label="Nomor rekening" required htmlFor="payment-account">
          <Input id="payment-account" required maxLength={50} value={settings.paymentBankAccount} disabled={loading} onChange={(e) => setSettings({ ...settings, paymentBankAccount: e.target.value })} />
        </Field>
        <Field label="Nama pemilik rekening" required htmlFor="payment-holder">
          <Input id="payment-holder" required maxLength={100} value={settings.paymentAccountHolder} disabled={loading} onChange={(e) => setSettings({ ...settings, paymentAccountHolder: e.target.value })} />
        </Field>
        <Button type="submit" disabled={loading || saving}>
          <Icon name="check" size={16} />
          {loading ? "Memuat…" : saving ? "Menyimpan…" : "Simpan pengaturan"}
        </Button>
      </form>
    </Card>
  );
}
