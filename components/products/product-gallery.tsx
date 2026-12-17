"use client";
import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ImageIcon, ZoomIn } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/** Ảnh sản phẩm: bấm ảnh nhỏ để đổi ảnh lớn, bấm ảnh lớn để phóng to (xem lần lượt bằng nút hoặc phím mũi tên). */
export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  if (!images.length) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-xl border bg-muted text-muted-foreground" role="img" aria-label={`${name} (chưa có ảnh)`}>
        <ImageIcon className="size-10 opacity-40" aria-hidden />
      </div>
    );
  }
  const go = (d: number) => setActive((i) => (i + d + images.length) % images.length);
  const src = images[active];

  return (
    <div className="space-y-3">
      <button type="button" onClick={() => setOpen(true)} aria-label={`Phóng to ảnh ${active + 1} của ${name}`}
        className="group relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-xl border bg-white">
        <Image src={src} alt={`${name} – ảnh ${active + 1}`} fill priority={active === 0} sizes="(max-width: 1024px) 100vw, 50vw" className="object-contain p-2" />
        <span className="absolute right-3 bottom-3 flex items-center gap-1 rounded-full bg-background/90 px-2.5 py-1 text-xs shadow opacity-80 group-hover:opacity-100">
          <ZoomIn className="size-3.5" aria-hidden /> Phóng to
        </span>
        {images.length > 1 && <span className="absolute top-3 right-3 rounded-full bg-background/90 px-2 py-0.5 text-xs shadow">{active + 1}/{images.length}</span>}
      </button>

      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-2" role="list" aria-label="Ảnh sản phẩm">
          {images.map((img, i) => (
            <button key={img} type="button" role="listitem" onClick={() => setActive(i)} aria-label={`Xem ảnh ${i + 1}`} aria-current={i === active}
              className={cn("relative aspect-square overflow-hidden rounded-md border-2 bg-white transition", i === active ? "border-primary" : "border-transparent opacity-80 hover:opacity-100")}>
              <Image src={img} alt="" fill sizes="96px" className="object-contain p-1" />
            </button>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-1rem)] gap-2 p-2 sm:max-w-5xl"
          onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}>
          <DialogTitle className="sr-only">{name}</DialogTitle>
          <DialogDescription className="sr-only">Ảnh {active + 1} trên {images.length}. Dùng phím mũi tên để chuyển ảnh.</DialogDescription>
          <div className="relative h-[80vh] w-full bg-white">
            <Image src={src} alt={`${name} – ảnh ${active + 1}`} fill sizes="100vw" className="object-contain" />
            {images.length > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} aria-label="Ảnh trước" className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-background/90 p-2 shadow hover:bg-background">
                  <ChevronLeft className="size-6" />
                </button>
                <button type="button" onClick={() => go(1)} aria-label="Ảnh sau" className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-background/90 p-2 shadow hover:bg-background">
                  <ChevronRight className="size-6" />
                </button>
                <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-background/90 px-2 py-0.5 text-xs shadow">{active + 1}/{images.length}</span>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
