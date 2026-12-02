import { describe, expect, it } from "vitest";
import { sanitizeNewsContent } from "./sanitize-news-content";

describe("sanitizeNewsContent", () => {
  it("preserves supported news formatting while removing executable markup", () => {
    const safe = sanitizeNewsContent(
      '<p onclick="alert(1)">সংবাদ <strong>গুরুত্বপূর্ণ</strong><script>alert(2)</script><a href="javascript:alert(3)">লিংক</a></p>',
    );

    expect(safe).toContain("<p>");
    expect(safe).toContain("<strong>গুরুত্বপূর্ণ</strong>");
    expect(safe).not.toContain("<script");
    expect(safe).not.toContain("onclick");
    expect(safe).not.toContain("javascript:");
  });

  it("keeps links using the editor's supported web protocols", () => {
    const safe = sanitizeNewsContent('<a href="https://example.com/story">বিস্তারিত</a>');

    expect(safe).toBe('<a href="https://example.com/story">বিস্তারিত</a>');
  });
});