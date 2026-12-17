import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { renderMarkdown } from "@/lib/content/markdown";

describe("renderMarkdown", () => {
  it("tạo mục lục từ H2/H3 với id không dấu", () => {
    const { html, toc } = renderMarkdown("## Chi phí lắp đặt\n\n### Hệ 5 kW\n\n## Chi phí lắp đặt");
    expect(toc.map((t) => t.id)).toEqual(["chi-phi-lap-dat", "he-5-kw", "chi-phi-lap-dat-1"]);
    expect(html).toContain('<h2 id="chi-phi-lap-dat">');
  });
  it("loại bỏ script và thuộc tính nguy hiểm", () => {
    const { html } = renderMarkdown('<script>alert(1)</script><img src="x" onerror="alert(1)">\n\n[x](javascript:alert(1))');
    expect(html).not.toContain("<script");
    expect(html).not.toContain("onerror");
    expect(html).not.toContain("javascript:");
  });
  it("liên kết ngoài có nofollow, mở tab mới", () => {
    const { html } = renderMarkdown("[EVN](https://www.evn.com.vn)");
    expect(html).toContain('rel="noopener noreferrer nofollow"');
  });
});
