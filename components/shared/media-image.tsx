import Image from "next/image";
import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Ảnh tối ưu bằng next/image, có khung giữ chỗ khi chưa có ảnh. */
export function MediaImage({ src, alt, className, sizes = "(max-width: 768px) 100vw, 33vw", priority = false }: {
  src: string | null | undefined; alt: string; className?: string; sizes?: string; priority?: boolean;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-muted", className)}>
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" priority={priority} />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-muted-foreground" aria-label={`${alt} (chưa có ảnh)`} role="img">
          <ImageIcon className="size-10 opacity-40" aria-hidden />
        </div>
      )}
    </div>
  );
}
