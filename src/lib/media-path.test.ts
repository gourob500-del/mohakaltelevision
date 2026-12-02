import { describe, expect, it } from "vitest";
import { getMediaPathFromUrl, isSafeMediaPath } from "./media-path";

describe("media path authorization input", () => {
  it("accepts a safe uploaded-media path", () => {
    expect(isSafeMediaPath("news/123e4567-e89b-12d3-a456-426614174000/1730000000-ab12cd.jpg")).toBe(true);
  });

  it("rejects traversal and malformed paths", () => {
    expect(isSafeMediaPath("news/../private.png")).toBe(false);
    expect(isSafeMediaPath("news/%2e%2e/private.png")).toBe(false);
    expect(isSafeMediaPath("news\\private.png")).toBe(false);
    expect(isSafeMediaPath("/news/private.png")).toBe(false);
  });

  it("extracts media paths only from this site's media URLs", () => {
    expect(getMediaPathFromUrl("/api/public/media/news/u1/image.jpg")).toBe("news/u1/image.jpg");
    expect(
      getMediaPathFromUrl("https://mohakaltelevision.lovable.app/api/public/media/news/u1/image.jpg"),
    ).toBe("news/u1/image.jpg");
    expect(getMediaPathFromUrl("https://example.com/api/public/media/news/u1/image.jpg")).toBeNull();
    expect(getMediaPathFromUrl("/api/public/media/news/../private.png")).toBeNull();
  });
});