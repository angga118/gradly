"use client";

import { useEffect, useState } from "react";
import { FileDrop, type PickedFile } from "@/components/ui/file-drop";
import { FileImage } from "@/components/ui/file-image";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";
import { uploadDirect } from "@/lib/upload-client";

type Settings = {
  paymentBankName: string;
  paymentBankAccount: string;
  paymentAccountHolder: string;
  qrisImageKey: string;
};

const empty: Settings = { paymentBankName: "", paymentBankAccount: "", paymentAccountHolder: "", qrisImageKey: "" };

export default function PengaturanAdmin() {
  const [settings, setSettings] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [qrisFile, setQrisFile] = useState<PickedFile | null>(null);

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

  async function uploadQris() {
    if (!qrisFile) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const key = await uploadDirect(qrisFile.file, "qris");
      let res: Response;
      if (key) {
        res = await fetch("/api/site-config/qris", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ key, name: qrisFile.file.name }),
        });
      } else {
        const form = new FormData();
        form.set("file", qrisFile.file);
        res = await fetch("/api/site-config/qris", { method: "POST", body: form });
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal mengunggah QRIS.");
      setSettings(data.settings);
      setQrisFile(null);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunggah QRIS.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="w-full p-5 sm:p-7">
      <CardHeader title="Pembayaran Gradly" subtitle="Rekening dan QRIS ini ditampilkan kepada klien saat checkout." />
      <form onSubmit={save} className="mt-6">
        {error ? <p role="alert" className="rounded-xl bg-danger-soft/60 px-4 py-3 text-sm text-danger">{error}</p> : null}
        {saved ? <p role="status" className="rounded-xl bg-sage/50 px-4 py-3 text-sm">Pengaturan berhasil disimpan.</p> : null}
        <div className="mt-5 grid gap-8 xl:grid-cols-2">
          <section className="space-y-4">
            <div className="border-b border-ink/10 pb-3">
              <h2 className="font-medium">Transfer bank</h2>
              <p className="mt-1 text-xs text-ink/55">Informasi ini tampil di halaman pembayaran klien.</p>
            </div>
            <Field label="Nama bank" required htmlFor="payment-bank" hint="Contoh: BCA, BNI, atau Mandiri.">
              <Input id="payment-bank" required maxLength={100} value={settings.paymentBankName} disabled={loading} onChange={(e) => setSettings({ ...settings, paymentBankName: e.target.value })} />
            </Field>
            <Field label="Nomor rekening" required htmlFor="payment-account">
              <Input id="payment-account" required maxLength={50} value={settings.paymentBankAccount} disabled={loading} onChange={(e) => setSettings({ ...settings, paymentBankAccount: e.target.value })} />
            </Field>
            <Field label="Nama pemilik rekening" required htmlFor="payment-holder">
              <Input id="payment-holder" required maxLength={100} value={settings.paymentAccountHolder} disabled={loading} onChange={(e) => setSettings({ ...settings, paymentAccountHolder: e.target.value })} />
            </Field>
          </section>
          <section className="space-y-4">
            <div className="border-b border-ink/10 pb-3">
              <h2 className="font-medium">QRIS</h2>
              <p className="mt-1 text-xs text-ink/55">Unggah gambar PNG atau JPG, maksimal 5 MB.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 sm:items-center">
              <FileDrop key={settings.qrisImageKey} accept=".jpg,.jpeg,.png" maxMb={5} label="Pilih gambar QRIS" onPick={setQrisFile} />
              <div className="flex min-h-64 items-center justify-center rounded-2xl border border-ink/10 bg-white/60 p-4">
                {settings.qrisImageKey ? (
                  <div className="relative aspect-square w-full max-w-64 overflow-hidden rounded-xl bg-white p-2">
                    <FileImage fileKey={settings.qrisImageKey} alt="QRIS pembayaran Gradly" className="h-full w-full object-contain" />
                  </div>
                ) : <p className="text-center text-sm text-ink/50">Pratinjau QRIS akan tampil di sini.</p>}
              </div>
            </div>
            {qrisFile ? (
              <Button type="button" variant="secondary" disabled={saving} onClick={uploadQris}>
                <Icon name="upload" size={16} />
                {saving ? "Mengunggah…" : "Simpan gambar QRIS"}
              </Button>
            ) : null}
          </section>
        </div>
        <div className="mt-7 flex justify-end border-t border-ink/10 pt-5">
          <Button type="submit" disabled={loading || saving}>
            <Icon name="check" size={16} />
            {loading ? "Memuat…" : saving ? "Menyimpan…" : "Simpan rekening bank"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
