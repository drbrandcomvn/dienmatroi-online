import "server-only";
import { extractText, getDocumentProxy } from "unpdf";

/** Lấy văn bản từ PDF (miễn phí, chạy trên server). PDF dạng ảnh scan sẽ không có chữ. */
export async function pdfText(buf: Buffer, maxPages = 6): Promise<string> {
  const pdf = await getDocumentProxy(new Uint8Array(buf));
  const { text } = await extractText(pdf, { mergePages: false });
  return (Array.isArray(text) ? text.slice(0, maxPages) : [text]).join("\n").slice(0, 80_000);
}
