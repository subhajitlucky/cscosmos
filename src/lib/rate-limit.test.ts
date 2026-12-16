import { describe, expect, it } from "vitest";
import { getClientFingerprint, getClientIp } from "./rate-limit";

describe("getClientIp fallbacks", () => {
  it("prefers explicit IP headers when present", () => {
    const request = new Request("https://example.com", {
      headers: {
        "x-real-ip": "203.0.113.10",
        "x-forwarded-for": "198.51.100.7",
        "user-agent": "test-agent",
      },
    });
    expect(getClientIp(request)).toBe("203.0.113.10");
  });

  it("uses the normalized forwarded IP when x-real-ip is missing", () => {
    const request = new Request("https://example.com", {
      headers: { "x-forwarded-for": "not-an-ip, 198.51.100.7" },
    });
    expect(getClientIp(request)).toBe("198.51.100.7");
  });

  it("derives a deterministic fingerprint instead of sharing unknown", () => {
    const headers = {
      "user-agent": "Mozilla/5.0 test",
      "accept-language": "en-US,en;q=0.9",
      "accept-encoding": "gzip, br",
    };
    const first = new Request("https://example.com", { headers });
    const second = new Request("https://example.com", { headers });
    const other = new Request("https://example.com", {
      headers: { ...headers, "user-agent": "DifferentAgent/1.0" },
    });

    const firstIp = getClientIp(first);
    expect(firstIp).toMatch(/^fp:[0-9a-f]{24}$/);
    expect(getClientIp(second)).toBe(firstIp);
    expect(getClientIp(other)).not.toBe(firstIp);
    expect(getClientIp(other)).not.toBe("unknown");
    expect(getClientFingerprint(first)).toBe(firstIp);
  });

  it("falls back to unknown only when no IP or fingerprint headers exist", () => {
    const request = new Request("https://example.com");
    expect(getClientFingerprint(request)).toBe("");
    expect(getClientIp(request)).toBe("unknown");
  });
});
