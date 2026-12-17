import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { assertSafeUrl } from "@/lib/products/import/safe-fetch";

describe("assertSafeUrl (chống SSRF)", () => {
  it.each(["http://127.0.0.1/", "http://localhost/", "http://169.254.169.254/latest/", "http://[::1]/", "http://2130706433/",
    "http://0x7f.1/", "ftp://hang.com/", "https://hang.com:8443/", "https://user:pass@hang.com/", "file:///etc/passwd", "khong-phai-link"])(
    "chặn %s", (u) => expect(() => assertSafeUrl(u)).toThrow());
  it("cho phép link hãng", () => expect(assertSafeUrl("https://www.hang.com/san-pham/x?y=1").hostname).toBe("www.hang.com"));
});
