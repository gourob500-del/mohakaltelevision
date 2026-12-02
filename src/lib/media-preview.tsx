import { useEffect, useState, type ImgHTMLAttributes } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getMediaPathFromUrl } from "@/lib/media-path";

export async function resolveMediaPreviewUrl(value: string | null | undefined): Promise<string | null> {
  if (!value) return null;
  const path = getMediaPathFromUrl(value);
  if (!path) return value;

  try {
    const { data, error } = await supabase.storage.from("media").createSignedUrl(path, 300);
    return error || !data?.signedUrl ? value : data.signedUrl;
  } catch {
    return value;
  }
}

export function useMediaPreviewUrl(value: string | null | undefined): string | null {
  const [previewUrl, setPreviewUrl] = useState(value ?? null);

  useEffect(() => {
    let active = true;
    setPreviewUrl(value ?? null);
    void resolveMediaPreviewUrl(value).then((resolved) => {
      if (active) setPreviewUrl(resolved);
    });
    return () => {
      active = false;
    };
  }, [value]);

  return previewUrl;
}

type MediaPreviewImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src: string | null | undefined;
};

export function MediaPreviewImage({ src, ...props }: MediaPreviewImageProps) {
  const previewUrl = useMediaPreviewUrl(src);
  return previewUrl ? <img {...props} src={previewUrl} /> : null;
}