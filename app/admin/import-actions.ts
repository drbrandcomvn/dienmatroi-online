"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { assertStaff } from "@/lib/admin/auth";
import { scanProductPage } from "@/lib/products/import/scan";
import { SafeFetchError, safeFetch } from "@/lib/products/import/safe-fetch";
import type { ImportDraft } from "@/lib/products/import/types";
import { slugify } from "@/lib/utils/format";

const EDITORS = ["super_admin", "editor"] as const;

export interface ScanState {
  draft?: ImportDraft;
  error?: string;
  brandMatch?: string | null;
  existing?: { id: string; name: string; status: string } | null;
}

/** Bước 1: quét link. Kiểm tra quyền ở server; chưa ghi gì vào DB. */
export async function scanProductUrl(url: string): Promise<ScanState> {
  const staff = await assertStaff([...EDITORS]);
  let draft: ImportDraft;
  try {
    draft = await scanProductPage(url);
  } catch (e) {
    if (e instanceof SafeFetchError) return { error: e.message };
    console.error("[import] scan failed", e);
    return { error: "Không quét được trang này. Thử lại hoặc nhập tay." };
  }
  const sb = staff.supabase;
  // Khớp thương hiệu theo tên hoặc website
  const { data: brands } = await sb.from("brands").select("id, name, slug, website");
  const host = draft.host.replace(/^www\./, "");
  const bn = slugify(draft.brandName ?? "");
  const brand = (brands ?? []).find((b) => (b.website && host.endsWith(String(b.website).replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, ""))) || (bn && (slugify(b.name) === bn || b.slug === bn)));
  // Sản phẩm đã nhập từ cùng link?
  const { data: existing } = await sb.from("products").select("id, name, status").eq("source_url", draft.sourceUrl).maybeSingle();
  return { draft, brandMatch: brand?.id ?? null, existing: existing ?? null };
}

const IMG_EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

const SaveInput = z.object({
  existingId: z.string().uuid().nullable(),
  sourceUrl: z.string().url().max(2000),
  name: z.string().trim().min(2).max(200),
  slug: z.string().trim().max(120),
  model: z.string().trim().min(1).max(120),
  categoryId: z.string().uuid(),
  brandId: z.string().uuid().nullable(),
  newBrandName: z.string().trim().max(100).nullable(),
  shortDescription: z.string().trim().max(400).nullable(),
  datasheetUrl: z.string().url().max(2000).nullable(),
  capacity: z.number().nonnegative().nullable(),
  unit: z.string().trim().max(20).nullable(),
  productType: z.string().trim().max(60).nullable(),
  phase: z.union([z.literal(1), z.literal(3)]).nullable(),
  warrantyYears: z.number().min(0).max(50).nullable(),
  specifications: z.record(z.string().regex(/^[a-z0-9_]{1,60}$/), z.union([z.string().max(300), z.number()])),
  images: z.array(z.string().url().max(2000)).max(8),
  imagesAllowed: z.boolean(),
  imageCredit: z.string().trim().max(300).nullable(),
  // Không bao giờ xuất bản thẳng từ trang nhập: chỉ Nháp hoặc Chờ duyệt
  status: z.enum(["draft", "review"]),
});

/** Bước 2: lưu bản nháp. Chỉ status draft/review (không xuất bản), giá "liên hệ", có source_url. */
export async function saveImportedProduct(_prev: { error?: string }, fd: FormData): Promise<{ error?: string }> {
  const staff = await assertStaff([...EDITORS]);
  let input: z.infer<typeof SaveInput>;
  try {
    input = SaveInput.parse(JSON.parse(String(fd.get("payload") ?? "{}")));
  } catch {
    return { error: "Dữ liệu không hợp lệ. Kiểm tra tên, model, danh mục và các link." };
  }
  const sb = staff.supabase;

  if (input.existingId) {
    const { data: cur } = await sb.from("products").select("status").eq("id", input.existingId).maybeSingle();
    if (!cur) return { error: "Không tìm thấy sản phẩm cần cập nhật." };
    if (cur.status === "published") return { error: "Sản phẩm này đang xuất bản. Hãy chuyển về Nháp trong trang sửa trước khi cập nhật từ link hãng." };
  }

  let brandId = input.brandId;
  if (!brandId) {
    const name = input.newBrandName;
    if (!name) return { error: "Chọn thương hiệu hoặc nhập tên thương hiệu mới." };
    const origin = new URL(input.sourceUrl).origin;
    const ins = await sb.from("brands").insert({ name, slug: slugify(name) || `brand-${randomUUID().slice(0, 6)}`, website: origin, is_active: true }).select("id").single();
    if (ins.error) return { error: ins.error.code === "23505" ? "Thương hiệu đã tồn tại, hãy chọn trong danh sách." : "Không tạo được thương hiệu." };
    brandId = ins.data.id as string;
  }

  // Ảnh: chỉ khi Admin xác nhận được phép dùng; sao chép về kho của website, ghi nguồn
  const imageUrls: string[] = [];
  const failed: string[] = [];
  if (input.imagesAllowed) {
    const base = slugify(input.slug || input.name).slice(0, 60) || "san-pham";
    const now = new Date();
    for (const src of input.images) {
      try {
        const img = await safeFetch(src, { maxBytes: 8 * 1024 * 1024, accept: "image/avif,image/webp,image/png,image/jpeg", allowTypes: /^image\/(jpeg|png|webp|avif)/, timeoutMs: 15_000 });
        const type = img.contentType.split(";")[0].trim();
        const path = `products/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${base}-${randomUUID().slice(0, 8)}.${IMG_EXT[type]}`;
        const up = await sb.storage.from("public-media").upload(path, img.body, { contentType: type, upsert: false });
        if (up.error) { failed.push(src); continue; }
        imageUrls.push(sb.storage.from("public-media").getPublicUrl(path).data.publicUrl);
      } catch {
        failed.push(src);
      }
    }
  }

  let slug = slugify(input.slug || `${input.name}`) || `san-pham-${randomUUID().slice(0, 6)}`;
  const { data: clash } = await sb.from("products").select("id").eq("slug", slug).maybeSingle();
  if (clash && clash.id !== input.existingId) slug = `${slug}-${randomUUID().slice(0, 4)}`;

  const row: Record<string, unknown> = {
    name: input.name, slug, model: input.model, category_id: input.categoryId, brand_id: brandId,
    short_description: input.shortDescription, datasheet_url: input.datasheetUrl,
    capacity: input.capacity, unit: input.unit, product_type: input.productType, phase: input.phase,
    warranty_years: input.warrantyYears, specifications: input.specifications,
    source_url: input.sourceUrl, imported_at: new Date().toISOString(), status: input.status,
  };
  if (imageUrls.length) {
    row.thumbnail_url = imageUrls[0];
    row.gallery = imageUrls.slice(1);
    row.image_credit = input.imageCredit;
  }
  const res = input.existingId
    ? await sb.from("products").update(row).eq("id", input.existingId).select("id").single()
    : await sb.from("products").insert({ ...row, price_type: "contact" }).select("id").single();
  if (res.error) {
    console.error("[import] save failed", res.error);
    return { error: res.error.code === "42501" ? "Không có quyền lưu sản phẩm." : res.error.code === "42703" ? "Database chưa có cột nguồn (cần chạy migration 0006)." : "Không lưu được sản phẩm. Vui lòng thử lại." };
  }
  updateTag("products");
  redirect(`/admin/san-pham/${res.data.id}/?nhap=${failed.length ? "thieu-anh" : "1"}`);
}
