import { createFileRoute } from "@tanstack/react-router";
import { getMediaPathFromUrl, isSafeMediaPath } from "@/lib/media-path";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const PUBLIC_IMAGE_FIELDS = new Set([
  "image",
  "image_url",
  "featured_image",
  "logo_url",
  "background_url",
  "ad_image_url",
]);

function collectImageUrls(value: unknown, output: unknown[]) {
  if (Array.isArray(value)) {
    value.forEach((entry) => collectImageUrls(entry, output));
    return;
  }
  if (!value || typeof value !== "object") return;

  for (const [key, entry] of Object.entries(value)) {
    if (PUBLIC_IMAGE_FIELDS.has(key) && typeof entry === "string") output.push(entry);
    else collectImageUrls(entry, output);
  }
}

export const Route = createFileRoute("/api/public/media/$")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!isSafeMediaPath(path)) {
          return new Response("Not found", { status: 404 });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const [news, ads, epaperAds, issues, photoTemplates, websiteSettings, epaperSettings] = await Promise.all([
          supabaseAdmin
            .from("news")
            .select("featured_image, images")
            .eq("status", "PUBLISHED"),
          supabaseAdmin
            .from("ads")
            .select("image_url, is_active, starts_at, ends_at")
            .eq("is_active", true),
          supabaseAdmin
            .from("epaper_ads")
            .select("image_url")
            .eq("is_active", true),
          supabaseAdmin
            .from("epaper_issues")
            .select("pages, template")
            .eq("status", "PUBLISHED"),
          supabaseAdmin
            .from("photo_card_templates")
            .select("background_url, ad_image_url")
            .eq("is_active", true),
          supabaseAdmin
            .from("website_settings")
            .select("logo_url, favicon_url")
            .eq("id", 1)
            .maybeSingle(),
          supabaseAdmin
            .from("epaper_settings")
            .select("logo_url")
            .eq("id", 1)
            .maybeSingle(),
        ]);

        if ([news, ads, epaperAds, issues, photoTemplates, websiteSettings, epaperSettings].some((result) => result.error)) {
          return new Response("Not found", { status: 404 });
        }

        const publicImageUrls: unknown[] = [];
        for (const row of news.data ?? []) {
          publicImageUrls.push(row.featured_image);
          if (Array.isArray(row.images)) publicImageUrls.push(...row.images);
        }
        const now = Date.now();
        for (const ad of ads.data ?? []) {
          const withinSchedule =
            (!ad.starts_at || Date.parse(ad.starts_at) <= now) &&
            (!ad.ends_at || Date.parse(ad.ends_at) >= now);
          if (ad.is_active && withinSchedule) publicImageUrls.push(ad.image_url);
        }
        for (const ad of epaperAds.data ?? []) publicImageUrls.push(ad.image_url);
        for (const issue of issues.data ?? []) {
          collectImageUrls(issue.pages, publicImageUrls);
          collectImageUrls(issue.template, publicImageUrls);
        }
        for (const template of photoTemplates.data ?? []) {
          publicImageUrls.push(template.background_url, template.ad_image_url);
        }
        publicImageUrls.push(
          websiteSettings.data?.logo_url,
          websiteSettings.data?.favicon_url,
          epaperSettings.data?.logo_url,
        );

        if (!publicImageUrls.some((url) => getMediaPathFromUrl(url) === path)) {
          return new Response("Not found", { status: 404 });
        }

        const { data, error } = await supabaseAdmin.storage.from("media").download(path);
        if (error || !data) return new Response("Not found", { status: 404 });
        const contentType = data.type.toLowerCase();
        if (!ALLOWED_IMAGE_TYPES.has(contentType)) return new Response("Not found", { status: 404 });

        return new Response(data, {
          headers: {
            "content-type": contentType,
            "cache-control": "public, max-age=300",
            "x-content-type-options": "nosniff",
          },
        });
      },
    },
  },
});
