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
      className={cn("inline-flex items-center", className)}
    >
      <Image
        src="/logo-transparent.png"
        alt="Gradly"
        width={817}
        height={248}
        sizes="160px"
        preload
        className={cn(
          "block h-auto w-24",
          tone === "paper" && "brightness-0 invert",
        )}
      />
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} className="inline-flex" aria-label="Gradly, ke beranda">
      {content}
    </Link>
  );
}
