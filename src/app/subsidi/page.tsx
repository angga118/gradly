import type { Metadata } from "next";
import { PublicShell } from "@/components/layout/public-shell";
import { SubsidiView } from "@/components/public/subsidi-view";

export const metadata: Metadata = {
  title: "Program subsidi SKTM & KIP-K",
  description:
    "Program subsidi Gradly untuk pemegang SKTM dan penerima KIP-K: potongan 40% dari harga dasar hingga Rp 80.000, didukung kontribusi 5% klien reguler.",
  alternates: { canonical: "/subsidi" },
};

export default function SubsidiPage() {
  return (
    <PublicShell>
      <SubsidiView />
    </PublicShell>
  );
}
