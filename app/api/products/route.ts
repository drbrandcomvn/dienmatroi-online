import { NextResponse, type NextRequest } from "next/server";
import { searchProducts } from "@/lib/data/catalog";

/** Tìm sản phẩm cho trang so sánh. Chỉ đọc dữ liệu đã xuất bản, trả trường tối thiểu. */
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 80);
  const category = req.nextUrl.searchParams.get("danh-muc") ?? undefined;
  if (category && !/^[a-z0-9-]{1,60}$/.test(category)) return NextResponse.json({ error: "Danh mục không hợp lệ" }, { status: 400 });
  const items = await searchProducts(q, category, 10);
  return NextResponse.json(
    { items: items.map((p) => ({ id: p.id, slug: p.slug, name: p.name, brand: p.brand.name, category: p.category.slug })) },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } },
  );
}
