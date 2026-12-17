import { describe, expect, it } from "vitest";
import { isPublicIp } from "@/lib/products/import/ip";

describe("isPublicIp (chống SSRF)", () => {
  it.each(["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1",
    "::1", "::", "fe80::1", "fd00::1", "::ffff:127.0.0.1", "::ffff:7f00:1", "::ffff:169.254.169.254", "64:ff9b::a9fe:a9fe", "2001:db8::1", "not-an-ip"])(
    "chặn %s", (ip) => expect(isPublicIp(ip)).toBe(false));
  it.each(["8.8.8.8", "1.1.1.1", "203.113.1.1", "2606:4700:4700::1111", "::ffff:8.8.8.8"])(
    "cho phép %s", (ip) => expect(isPublicIp(ip)).toBe(true));
});
