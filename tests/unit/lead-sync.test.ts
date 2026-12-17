import { describe, expect, it } from "vitest";
import { MAX_ATTEMPTS, nextRetryAt, safeEqual, sign, verifySignature } from "@/lib/leads/sync-core";

describe("lead sync core", () => {
  it("lịch thử lại 1m/5m/30m/2h/12h rồi dừng", () => {
    const now = 0;
    expect(nextRetryAt(1, now)?.getTime()).toBe(60_000);
    expect(nextRetryAt(2, now)?.getTime()).toBe(300_000);
    expect(nextRetryAt(5, now)?.getTime()).toBe(12 * 3600_000);
    expect(nextRetryAt(MAX_ATTEMPTS, now)).toBeNull();
    expect(MAX_ATTEMPTS).toBe(6);
  });
  it("chữ ký HMAC kiểm tra được và phát hiện sửa đổi", () => {
    const sig = sign('{"a":1}', "s3cret");
    expect(verifySignature('{"a":1}', sig, "s3cret")).toBe(true);
    expect(verifySignature('{"a":2}', sig, "s3cret")).toBe(false);
    expect(verifySignature('{"a":1}', "zz", "s3cret")).toBe(false);
  });
  it("so sánh bí mật", () => {
    expect(safeEqual("Bearer x", "Bearer x")).toBe(true);
    expect(safeEqual("Bearer x", "Bearer y")).toBe(false);
  });
});
