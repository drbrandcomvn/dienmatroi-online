# SEO

## URL

`/`, `/cam-nang/`, `/cam-nang/[chuyen-muc]/`, `/cam-nang/[chuyen-muc]/[slug]/`, `/thiet-bi/`, `/tam-pin/`, `/bien-tan/`, `/pin-luu-tru/`, `/vat-tu/`, `/san-pham/[slug]/`, `/so-sanh/`, `/combo/`, `/combo/[slug]/`, `/cong-cu/tinh-dien-mat-troi/`, `/nha-thau/`, `/nha-thau/[tinh]/` (chỉ khi ≥ 3 nhà thầu), `/nha-thau/[slug]/`, `/cong-trinh/`, `/cong-trinh/[slug]/`, `/yeu-cau-tu-van/`, trang pháp lý. Luôn có `/` cuối; bài sai chuyên mục 301 về URL đúng.

## Metadata

`buildMetadata()`: title (template `%s | DIENMATROI.ONLINE`), description, canonical tuyệt đối, Open Graph, Twitter, robots. Trang phân trang canonical về chính nó (`?trang=N`). Trang có bộ lọc/sắp xếp: canonical về trang gốc + `noindex, follow`. `/so-sanh/` luôn noindex.

## Chống crawl vô hạn

Bộ lọc là form GET (không tạo link), liên kết lọc combo/công trình có `rel="nofollow"`, `robots.txt` chặn `/so-sanh/`, `/admin/`, `/api/` và các tham số sắp xếp/khoảng giá/công suất.

## Structured data

Organization + WebSite (toàn site), BreadcrumbList (mọi trang có breadcrumb), Article/BlogPosting (bài viết), FAQPage (chỉ khi bài có FAQ), Product (sản phẩm; `Offer` chỉ khi giá niêm yết có nguồn), LocalBusiness (nhà thầu đủ địa chỉ và SĐT). Không có AggregateRating/Review.

## Sitemap

`/sitemap.xml` sinh từ dữ liệu đã xuất bản, chỉ URL canonical. Khai báo trong GSC.

## Theo dõi (GTM → GA4)

Sự kiện `dataLayer`: page_view, view_product, compare_product, calculator_start, calculator_complete, lead_form_start, generate_lead, click_phone, click_zalo, download_datasheet. Không đẩy dữ liệu cá nhân. Cấu hình GA4 Event tag trong GTM theo tên sự kiện; đánh dấu `generate_lead` là chuyển đổi.

## Redirect

Bảng `redirects` (Admin > Chuyển hướng), áp dụng trong `proxy.ts`, cache 5 phút.
