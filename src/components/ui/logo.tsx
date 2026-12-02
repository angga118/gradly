import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";

export function Logo({
  className,
  href = "/",
  tone = "ink",
}: {
  className?: string;
  href?: string | null;
  tone?: "ink" | "paper";
}) {
  const content = (
    <span
      className={cn(
        "inline-flex items-center",
        tone === "paper" && "rounded-2xl bg-white p-1.5 shadow-soft",
        className,
      )}
    >
      {/* Potong margin putih besar di berkas asli; isi logo ada di ±x283–1095, y253–498. */}
      <span className="relative block h-8 w-24 overflow-hidden">
        <Image
          src="/logobaru.jpg"
          alt="Gradly"
          width={1376}
          height={768}
          sizes="320px"
          preload
          className={cn(
            "absolute left-1/2 top-[calc(50%_+_1px)] w-[163.8%] max-w-none -translate-x-1/2 -translate-y-1/2",
            tone === "ink" && "mix-blend-darken",
          )}
        />
      </span>
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} className="inline-flex" aria-label="Gradly, ke beranda">
      {content}
    </Link>
  );
}
