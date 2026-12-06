import { useCallback } from "react";
import { useServerFn } from "@tanstack/react-start";
import { fetchSettings } from "@/lib/queries";
import { fetchActiveTemplate, renderPhotoCard, type PhotoCardNews } from "@/lib/photo-card";
import { resolveMediaPreviewUrl } from "@/lib/media-preview";
import { supabase } from "@/integrations/supabase/client";
import { postPublishedNewsToFacebook } from "@/lib/facebook.functions";

type PublishOptions = { manual?: boolean; pageIds?: string[] };

/** Reuses the active client-side photo-card template, then sends its private image to the server. */
export function useFacebookNewsPublisher() {
  const post = useServerFn(postPublishedNewsToFacebook);

  return useCallback(async (newsId: string, options: PublishOptions = {}) => {
    const request = {
      newsId,
      ...(options.manual ? { manual: true, pageIds: options.pageIds ?? [] } : {}),
    };
    const first = await post({ data: request });
    if (!("needsImage" in first) || first.needsImage !== true) return first;

    try {
      const [{ data: auth }, { data: news, error: newsError }, settings, template] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from("news")
          .select("id, slug, title, status, featured_image, reporter_name, reporter_designation, published_at, summary, content")
          .eq("id", newsId)
          .eq("status", "PUBLISHED")
          .maybeSingle(),
        fetchSettings(),
        fetchActiveTemplate(),
      ]);
      if (!auth.user) throw new Error("লগইন প্রয়োজন।");
      if (newsError) throw new Error(newsError.message);
      if (!news) throw new Error("প্রকাশিত সংবাদটি পাওয়া যায়নি।");
      if (!settings) throw new Error("ওয়েবসাইটের সেটিংস পাওয়া যায়নি।");

      const [logoUrl, imageUrl, backgroundUrl, adImageUrl] = await Promise.all([
        resolveMediaPreviewUrl(settings.logo_url),
        resolveMediaPreviewUrl(news.featured_image),
        resolveMediaPreviewUrl(template.background_url),
        resolveMediaPreviewUrl(template.ad_image_url),
      ]);
      const image = await renderPhotoCard(
        { ...news, featured_image: imageUrl } as PhotoCardNews,
        { ...settings, logo_url: logoUrl },
        { ...template, background_url: backgroundUrl, ad_image_url: adImageUrl },
      );
      const path = `facebook-cards/${auth.user.id}/${newsId}/${crypto.randomUUID()}.png`;
      const { error: uploadError } = await supabase.storage.from("media").upload(path, image, {
        contentType: "image/png",
        upsert: false,
      });
      if (uploadError) throw new Error(uploadError.message);
      return await post({ data: { ...request, imagePath: path } });
    } catch (error) {
      const cardError = error instanceof Error ? error.message : "ফটোকার্ড তৈরি করা যায়নি।";
      return await post({ data: { ...request, cardError } });
    }
  }, [post]);
}