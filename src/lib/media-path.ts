const MEDIA_ROUTE_PREFIX = "/api/public/media/";
const ALLOWED_MEDIA_ORIGINS = new Set([
  "https://mohakaltelevision.lovable.app",
  "https://id-preview--1cec4d6c-3d80-4907-ad40-94e4a965a12e.lovable.app",
]);

export function isSafeMediaPath(path: string): boolean {
  if (
    !path ||
    path.length > 512 ||
    path.startsWith("/") ||
    path.endsWith("/") ||
    path.includes("\\") ||
    path.includes("//")
  ) {
    return false;
  }

  return path.split("/").every(
    (segment) =>
      segment !== "" &&
      segment !== "." &&
      segment !== ".." &&
      /^[A-Za-z0-9._-]+$/.test(segment),
  );
}

export function getMediaPathFromUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;

  try {
    const rawPath = value
      .replace(/^https?:\/\/[^/]+/i, "")
      .split(/[?#]/, 1)[0] ?? "";
    const rawSegments = rawPath.split("/");
    for (const rawSegment of rawSegments) {
      const segment = decodeURIComponent(rawSegment);
      if (segment === "." || segment === "..") return null;
    }

    const url = new URL(value, "https://mohakaltelevision.lovable.app");
    if (!ALLOWED_MEDIA_ORIGINS.has(url.origin) || !url.pathname.startsWith(MEDIA_ROUTE_PREFIX)) {
      return null;
    }

    const path = decodeURIComponent(url.pathname.slice(MEDIA_ROUTE_PREFIX.length));
    return isSafeMediaPath(path) ? path : null;
  } catch {
    return null;
  }
}