/** Hiển thị trường thông tin tổ chức; "TBD" hoặc rỗng → "Đang cập nhật" (không bịa thông tin pháp lý). */
export const orgValue = (v: string | null | undefined) => (!v || v === "TBD" ? "Đang cập nhật" : v);
export const isTbd = (v: string | null | undefined) => !v || v === "TBD";
