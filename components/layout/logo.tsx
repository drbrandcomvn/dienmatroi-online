import Link from "next/link";
import Image from "next/image";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`flex items-center gap-2 font-extrabold tracking-tight ${className}`} aria-label="DIENMATROI.ONLINE - Trang chủ">
      <Image src="/logos/logo.svg" alt="" width={32} height={32} priority />
      <span className="text-[15px] sm:text-base">
        DIENMATROI<span className="text-primary">.ONLINE</span>
      </span>
    </Link>
  );
}
