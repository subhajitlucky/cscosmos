import { describe, expect, it } from "vitest";
import { getModule } from "@/lib/module-registry";
import { anonymizeMember, isValidTopicSlug } from "./[topicSlug]/comments/route";

describe("comments route helpers", () => {
  it("anonymizes authors to a stable Member-xxxx alias", () => {
    const alias = anonymizeMember("user-123");
    expect(alias).toMatch(/^Member-[0-9A-F]{4}$/);
    expect(anonymizeMember("user-123")).toBe(alias);
    expect(anonymizeMember("user-456")).not.toBe(alias);
    expect(alias).not.toContain("@");
  });

  it("accepts registered topic and module slugs", () => {
    expect(isValidTopicSlug("reactcosmos")).toBe(true);
    expect(isValidTopicSlug("ai-engineering-foundations")).toBe(true);

    const module = getModule("ai-engineering-foundations");
    const subtopicSlug = module?.subtopics[0]?.slug;
    expect(subtopicSlug).toBeTruthy();
    expect(isValidTopicSlug(subtopicSlug)).toBe(true);
  });

  it("rejects unknown, empty, oversized, and non-string slugs", () => {
    expect(isValidTopicSlug("unknown-topic-slug")).toBe(false);
    expect(isValidTopicSlug("")).toBe(false);
    expect(isValidTopicSlug(`reactcosmos${"a".repeat(200)}`)).toBe(false);
    expect(isValidTopicSlug("reactcosmos/../secret")).toBe(false);
    expect(isValidTopicSlug(null)).toBe(false);
    expect(isValidTopicSlug(42)).toBe(false);
  });
});
