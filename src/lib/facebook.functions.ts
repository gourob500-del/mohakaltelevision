import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  buildFacebookCaption,
  buildFacebookComment,
  FACEBOOK_GRAPH_VERSION,
  newsLink,
} from "@/lib/facebook";

const GRAPH = `https://graph.facebook.com/${FACEBOOK_GRAPH_VERSION}`;
const CALLBACK_PATH = "/api/public/facebook-callback";
type AuthContext = { userId: string; supabase: import("@supabase/supabase-js").SupabaseClient };

type NewsRow = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  reporter_name: string | null;
  reporter_designation: string | null;
  published_at: string | null;
  featured_image: string | null;
  status: string;
  author_id: string;
};

type FacebookPageSecret = {
  page_id: string;
  name: string;
  access_token: string;
};

type FacebookPostResult = {
  pageId: string;
  pageName: string;
  status: "SUCCESS" | "PARTIAL" | "FAILED" | "SKIPPED";
  error: string | null;
};

async function assertAdmin(context: AuthContext) {
  const { data: isAdmin, error: roleError } = await context.supabase.rpc("is_admin", {
    _user_id: context.userId,
  });
  if (roleError) throw new Error(roleError.message);
  if (!isAdmin) throw new Error("Forbidden");
  const { data: profile, error: profileError } = await context.supabase
    .from("profiles")
    .select("status")
    .eq("id", context.userId)
    .maybeSingle();
  if (profileError) throw new Error(profileError.message);
  if (profile?.status !== "ACTIVE") throw new Error("Forbidden");
}

/** Starts the provider sign-in using an expiring, single-use state row. */
export const startFacebookOAuth = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const appId = process.env["FACEBOOK_APP_ID"];
    const appSecret = process.env["FACEBOOK_APP_SECRET"];
    if (!appId || !appSecret) throw new Error("Facebook App ID/Secret সংরক্ষিত নেই।");

    const redirectUri = new URL(CALLBACK_PATH, getRequest().url).href;
    const state = crypto.randomUUID();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date();
    await supabaseAdmin.from("facebook_oauth_states").delete().lt("expires_at", now.toISOString());
    const { error } = await supabaseAdmin.from("facebook_oauth_states").insert({
      state,
      admin_user_id: context.userId,
      expires_at: new Date(now.getTime() + 10 * 60 * 1000).toISOString(),
    });
    if (error) throw new Error(error.message);

    const authorization = new URL(`https://www.facebook.com/${FACEBOOK_GRAPH_VERSION}/dialog/oauth`);
    authorization.search = new URLSearchParams({
      client_id: appId,
      redirect_uri: redirectUri,
      state,
      response_type: "code",
      scope: "pages_show_list,pages_read_engagement,pages_manage_posts,pages_manage_engagement",
    }).toString();
    return { url: authorization.href, redirectUri };
  });

/** Safe admin data for the multi-page connection and retry dashboard. */
export const getFacebookAdminData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [accountsQ, pagesQ, historyQ, newsQ] = await Promise.all([
      supabaseAdmin.from("facebook_accounts").select("id, facebook_user_id, name, token_expires_at, created_at").order("created_at", { ascending: false }),
      supabaseAdmin.from("facebook_pages").select("id, page_id, account_id, name, category, auto_enabled, updated_at").order("name"),
      supabaseAdmin.from("facebook_posts").select("id, news_id, fb_post_id, fb_comment_id, status, error, created_at, updated_at, page_id, page_name, attempt_count, source, news:news_id(title, slug)").order("created_at", { ascending: false }).limit(100),
      supabaseAdmin.from("news").select("id, slug, title, featured_image, reporter_name, reporter_designation, published_at").eq("status", "PUBLISHED").order("published_at", { ascending: false }).limit(30),
    ]);
    for (const result of [accountsQ, pagesQ, historyQ, newsQ]) {
      if (result.error) throw new Error(result.error.message);
    }
    const accountNames = new Map((accountsQ.data ?? []).map((account) => [account.id, account.name]));
    return {
      accounts: accountsQ.data ?? [],
      pages: (pagesQ.data ?? []).map((page) => ({
        ...page,
        account_name: accountNames.get(page.account_id) ?? "Facebook account",
      })),
      history: historyQ.data ?? [],
      recentNews: newsQ.data ?? [],
      appConfigured: Boolean(process.env["FACEBOOK_APP_ID"] && process.env["FACEBOOK_APP_SECRET"]),
      callbackPath: CALLBACK_PATH,
    };
  });

/** Changes the auto-post setting for one page. */
export const setFacebookPageAutoPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ pageId: z.string().trim().min(1).max(120), enabled: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin.from("facebook_pages")
      .update({ auto_enabled: data.enabled, updated_at: new Date().toISOString() })
      .eq("page_id", data.pageId).select("id").maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("Facebook পেজটি পাওয়া যায়নি।");
    return { ok: true };
  });

/** Disconnects an account and its page credentials while retaining its post history. */
export const disconnectFacebookAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("facebook_accounts").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

async function readNews(
  admin: import("@supabase/supabase-js").SupabaseClient,
  newsId: string,
): Promise<NewsRow | null> {
  const { data, error } = await admin
    .from("news")
    .select("id, slug, title, summary, reporter_name, reporter_designation, published_at, featured_image, status, author_id")
    .eq("id", newsId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as NewsRow | null) ?? null;
}

/** Starts the provider sign-in using an expiring, single-use state row. */
export const startFacebookOAuth = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const appId = process.env["FACEBOOK_APP_ID"];
    const appSecret = process.env["FACEBOOK_APP_SECRET"];
    if (!appId || !appSecret) throw new Error("Facebook App ID/Secret সংরক্ষিত নেই।");

    const request = getRequest();
    const redirectUri = new URL(CALLBACK_PATH, request.url).href;
    const state = crypto.randomUUID();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date();
    await supabaseAdmin.from("facebook_oauth_states").delete().lt("expires_at", now.toISOString());
    const { error } = await supabaseAdmin.from("facebook_oauth_states").insert({
      state,
      admin_user_id: context.userId,
      expires_at: new Date(now.getTime() + 10 * 60 * 1000).toISOString(),
    });
    if (error) throw new Error(error.message);

    const authorization = new URL(`https://www.facebook.com/${FACEBOOK_GRAPH_VERSION}/dialog/oauth`);
    authorization.search = new URLSearchParams({
      client_id: appId,
      redirect_uri: redirectUri,
      state,
      response_type: "code",
      scope: "pages_show_list,pages_read_engagement,pages_manage_posts,pages_manage_engagement",
    }).toString();
    return { url: authorization.href, redirectUri };
  });

/** Returns safe page/account metadata and post history; access tokens never leave the server. */
export const getFacebookAdminData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [accountsQ, pagesQ, historyQ, newsQ] = await Promise.all([
      supabaseAdmin
        .from("facebook_accounts")
        .select("id, facebook_user_id, name, token_expires_at, created_at")
        .order("created_at", { ascending: false }),
      supabaseAdmin
        .from("facebook_pages")
        .select("id, page_id, account_id, name, category, auto_enabled, updated_at")
        .order("name"),
      supabaseAdmin
        .from("facebook_posts")
        .select("id, news_id, fb_post_id, fb_comment_id, status, error, created_at, updated_at, page_id, page_name, attempt_count, source, news:news_id(title, slug)")
        .order("created_at", { ascending: false })
        .limit(100),
      supabaseAdmin
        .from("news")
        .select("id, slug, title, featured_image, reporter_name, reporter_designation, published_at")
        .eq("status", "PUBLISHED")
        .order("published_at", { ascending: false })
        .limit(30),
    ]);
    for (const result of [accountsQ, pagesQ, historyQ, newsQ]) {
      if (result.error) throw new Error(result.error.message);
    }
    const accountNames = new Map((accountsQ.data ?? []).map((account) => [account.id, account.name]));
    return {
      accounts: accountsQ.data ?? [],
      pages: (pagesQ.data ?? []).map((page) => ({
        ...page,
        account_name: accountNames.get(page.account_id) ?? "Facebook account",
      })),
      history: historyQ.data ?? [],
      recentNews: newsQ.data ?? [],
      appConfigured: Boolean(process.env["FACEBOOK_APP_ID"] && process.env["FACEBOOK_APP_SECRET"]),
      callbackPath: CALLBACK_PATH,
    };
  });

const pageToggleSchema = z.object({ pageId: z.string().trim().min(1).max(120), enabled: z.boolean() });

/** Turns automatic posting on or off for one connected page. */
export const setFacebookPageAutoPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => pageToggleSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("facebook_pages")
      .update({ auto_enabled: data.enabled, updated_at: new Date().toISOString() })
      .eq("page_id", data.pageId)
      .select("id")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("Facebook পেজটি পাওয়া যায়নি।");
    return { ok: true };
  });

/** Removes one connected account and its page credentials without deleting post history. */
export const disconnectFacebookAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("facebook_accounts").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const postRequestSchema = z.object({
  newsId: z.string().uuid(),
  imagePath: z.string().trim().min(1).max(512).optional(),
  cardError: z.string().trim().max(500).optional(),
  manual: z.boolean().optional(),
  pageIds: z.array(z.string().trim().min(1).max(120)).max(25).optional(),
});

/**
 * Publication hook. First call returns needsImage; the browser renders the existing
 * photo-card template, uploads the PNG privately, and calls again with its object path.
 */
export const postPublishedNewsToFacebook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => postRequestSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const news = await readNews(supabaseAdmin, data.newsId);
    if (!news || news.status !== "PUBLISHED" || !news.published_at) {
      return { ok: false as const, error: "শুধু প্রকাশিত সংবাদ Facebook-এ পাঠানো যাবে।" };
    }
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("is_admin", {
      _user_id: context.userId,
    });
    if (roleError) throw new Error(roleError.message);
    const adminUser = isAdmin === true;
    if (!adminUser && news.author_id !== context.userId) throw new Error("Forbidden");
    const manual = data.manual === true;
    if (manual && !adminUser) throw new Error("Forbidden");
    if (!news.featured_image) {
      return { ok: false as const, error: "ফটোকার্ডের জন্য সংবাদে প্রধান ছবি থাকতে হবে।" };
    }

    let targetQuery = supabaseAdmin
      .from("facebook_pages")
      .select("page_id, name, access_token, auto_enabled");
    if (manual) {
      const selected = [...new Set(data.pageIds ?? [])];
      if (selected.length === 0) return { ok: false as const, error: "অন্তত একটি Facebook পেজ নির্বাচন করুন।" };
      targetQuery = targetQuery.in("page_id", selected);
    } else {
      targetQuery = targetQuery.eq("auto_enabled", true);
    }
    const { data: pages, error: pagesError } = await targetQuery;
    if (pagesError) throw new Error(pagesError.message);
    const targets = (pages ?? []) as FacebookPageSecret[];
    if (manual && targets.length !== new Set(data.pageIds ?? []).size) {
      return { ok: false as const, error: "নির্বাচিত কোনো পেজ আর সংযুক্ত নেই।" };
    }
    if (targets.length === 0) {
      return { skipped: true as const, reason: manual ? "সংযুক্ত পেজ পাওয়া যায়নি।" : "কোনো পেজে স্বয়ংক্রিয় পোস্ট চালু নেই।" };
    }
    const source = manual ? "MANUAL" : "AUTO";
    if (data.cardError) {
      const message = `ফটোকার্ড তৈরি হয়নি: ${data.cardError}`.slice(0, 500);
      await Promise.all(targets.map((page) =>
        supabaseAdmin.from("facebook_posts").upsert(
          {
            news_id: news.id,
            page_id: page.page_id,
            page_name: page.name,
            status: "FAILED",
            error: message,
            source,
            attempt_count: 1,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "news_id,page_id", ignoreDuplicates: true },
        ),
      ));
      return { ok: false as const, error: message };
    }
    if (!data.imagePath) return { needsImage: true as const, pageCount: targets.length };
    if (!isOwnedCardPath(data.imagePath, context.userId, news.id)) {
      return { ok: false as const, error: "ফটোকার্ডের ফাইল যাচাই করা যায়নি।" };
    }

    const { data: site, error: siteError } = await supabaseAdmin
      .from("website_settings")
      .select("site_name, website_url")
      .eq("id", 1)
      .maybeSingle();
    if (siteError) throw new Error(siteError.message);
    const outcomes: FacebookPostResult[] = [];
    for (const page of targets) {
      outcomes.push(await postToPage(supabaseAdmin, news, page, data.imagePath, source, site));
    }
    return {
      ok: outcomes.some((item) => item.status === "SUCCESS") && outcomes.every((item) => item.status === "SUCCESS" || item.status === "SKIPPED"),
      results: outcomes,
    };
  });


async function claimPostRow(
  admin: import("@supabase/supabase-js").SupabaseClient,
  news: NewsRow,
  page: FacebookPageSecret,
  imagePath: string,
  source: string,
): Promise<{ id: string; claimed: boolean; postId: string | null }> {
  const now = new Date().toISOString();
  const { data: inserted, error: insertError } = await admin
    .from("facebook_posts")
    .upsert(
      {
        news_id: news.id,
        page_id: page.page_id,
        page_name: page.name,
        status: "QUEUED",
        error: null,
        source,
        image_path: imagePath,
        attempt_count: 1,
        updated_at: now,
      },
      { onConflict: "news_id,page_id", ignoreDuplicates: true },
    )
    .select("id")
    .maybeSingle();
  if (insertError) throw new Error(insertError.message);
  if (inserted) return { id: inserted.id, claimed: true, postId: null };

  const { data: existing, error: readError } = await admin
    .from("facebook_posts")
    .select("id, status, updated_at, attempt_count, fb_post_id")
    .eq("news_id", news.id)
    .eq("page_id", page.page_id)
    .maybeSingle();
  if (readError) throw new Error(readError.message);
  if (!existing) throw new Error("Facebook পোস্টের অবস্থা সংরক্ষণ করা যায়নি।");
  if (existing.status === "SUCCESS") return { id: existing.id, claimed: false, postId: existing.fb_post_id };
  const queuedRecently = existing.status === "QUEUED" &&
    Date.now() - new Date(existing.updated_at).getTime() < 15 * 60 * 1000;
  if (queuedRecently) return { id: existing.id, claimed: false, postId: existing.fb_post_id };

  let update = admin
    .from("facebook_posts")
    .update({
      page_name: page.name,
      status: "QUEUED",
      error: null,
      source,
      image_path: imagePath,
      attempt_count: existing.attempt_count + 1,
      updated_at: now,
    })
    .eq("id", existing.id)
    .eq("status", existing.status)
    .eq("updated_at", existing.updated_at);
  if (existing.status === "QUEUED") {
    update = update.lt("updated_at", new Date(Date.now() - 15 * 60 * 1000).toISOString());
  }
  const { data: claimed, error: claimError } = await update.select("id").maybeSingle();
  if (claimError) throw new Error(claimError.message);
  return { id: existing.id, claimed: Boolean(claimed), postId: existing.fb_post_id };
}

async function postToPage(
  admin: import("@supabase/supabase-js").SupabaseClient,
  news: NewsRow,
  page: FacebookPageSecret,
  imagePath: string,
  source: string,
  site: { site_name: string | null; website_url: string | null } | null,
): Promise<FacebookPostResult> {
  let historyId: string | null = null;
  try {
    const reservation = await claimPostRow(admin, news, page, imagePath, source);
    historyId = reservation.id;
    if (!reservation.claimed) {
      return {
        pageId: page.page_id,
        pageName: page.name,
        status: reservation.postId ? "SUCCESS" : "SKIPPED",
        error: reservation.postId ? null : "এই পেজের পোস্ট ইতিমধ্যে চলছে বা সংরক্ষিত।",
      };
    }

    let postId = reservation.postId;
    if (!postId) {
      const { data: signed, error: signedError } = await admin.storage.from("media").createSignedUrl(imagePath, 60 * 60);
      if (signedError || !signed?.signedUrl) throw new Error("ফটোকার্ডের সাময়িক লিংক তৈরি করা যায়নি।");
      const body = new URLSearchParams({
        url: signed.signedUrl,
        caption: buildFacebookCaption(news, { site_name: site?.site_name, website_url: site?.website_url }),
        access_token: page.access_token,
      });
      const photoResponse = await fetch(`${GRAPH}/${encodeURIComponent(page.page_id)}/photos`, {
        method: "POST",
        body,
        signal: AbortSignal.timeout(25_000),
      });
      const photoData = (await photoResponse.json().catch(() => null)) as {
        id?: string;
        post_id?: string;
        error?: { message?: string };
      } | null;
      if (!photoResponse.ok || !photoData || photoData.error) {
        throw new Error(providerError(photoData?.error?.message, photoResponse.status));
      }
      postId = photoData.post_id ?? photoData.id ?? null;
      if (!postId) throw new Error("Facebook ছবির পোস্ট আইডি দেয়নি।");
      const { error: savePhotoError } = await admin
        .from("facebook_posts")
        .update({ fb_post_id: postId, updated_at: new Date().toISOString() })
        .eq("id", historyId);
      if (savePhotoError) throw new Error(savePhotoError.message);
    }

    const commentResponse = await fetch(`${GRAPH}/${encodeURIComponent(postId)}/comments`, {
      method: "POST",
      body: new URLSearchParams({
        message: buildFacebookComment(newsLink(news, site?.website_url)),
        access_token: page.access_token,
      }),
      signal: AbortSignal.timeout(25_000),
    });
    const commentData = (await commentResponse.json().catch(() => null)) as {
      id?: string;
      error?: { message?: string };
    } | null;
    if (!commentResponse.ok || !commentData || commentData.error || !commentData.id) {
      const error = providerError(commentData?.error?.message, commentResponse.status);
      await admin.from("facebook_posts").update({
        status: "PARTIAL",
        error,
        fb_post_id: postId,
        updated_at: new Date().toISOString(),
      }).eq("id", historyId);
      return { pageId: page.page_id, pageName: page.name, status: "PARTIAL", error };
    }
    const { error: successError } = await admin.from("facebook_posts").update({
      status: "SUCCESS",
      error: null,
      fb_post_id: postId,
      fb_comment_id: commentData.id,
      updated_at: new Date().toISOString(),
    }).eq("id", historyId);
    if (successError) throw new Error(successError.message);
    return { pageId: page.page_id, pageName: page.name, status: "SUCCESS", error: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Facebook পোস্ট ব্যর্থ হয়েছে।";
    if (historyId) {
      await admin.from("facebook_posts").update({
        status: "FAILED",
        error: message.slice(0, 500),
        updated_at: new Date().toISOString(),
      }).eq("id", historyId);
    }
    return { pageId: page.page_id, pageName: page.name, status: "FAILED", error: message };
  }
}

function providerError(message: string | undefined, status: number): string {
  return (message || `Facebook অনুরোধ ব্যর্থ হয়েছে (HTTP ${status})`).slice(0, 500);
}

/** Re-tries a failed or partial page post using the saved private photo-card file. */
export const retryFacebookPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: history, error: historyError } = await supabaseAdmin
      .from("facebook_posts")
      .select("id, news_id, page_id, page_name, image_path, status")
      .eq("id", data.id)
      .maybeSingle();
    if (historyError) throw new Error(historyError.message);
    if (!history || !history.page_id || !history.image_path) {
      throw new Error("এই পোস্টের ফটোকার্ড নেই; সংবাদটি থেকে আবার Facebook-এ পাঠান।");
    }
    if (history.status === "SUCCESS") return { skipped: true as const, reason: "পোস্টটি ইতিমধ্যে সফল হয়েছে।" };
    const [news, pageQ, siteQ] = await Promise.all([
      readNews(supabaseAdmin, history.news_id),
      supabaseAdmin.from("facebook_pages").select("page_id, name, access_token").eq("page_id", history.page_id).maybeSingle(),
      supabaseAdmin.from("website_settings").select("site_name, website_url").eq("id", 1).maybeSingle(),
    ]);
    if (pageQ.error) throw new Error(pageQ.error.message);
    if (siteQ.error) throw new Error(siteQ.error.message);
    if (!news || !pageQ.data) throw new Error("সংবাদ বা Facebook পেজটি আর পাওয়া যাচ্ছে না।");
    return postToPage(supabaseAdmin, news, pageQ.data as FacebookPageSecret, history.image_path, "RETRY", siteQ.data);
  });

function isOwnedCardPath(path: string, userId: string, newsId: string): boolean {
  const pieces = path.split("/");
  return pieces.length === 4 &&
    pieces[0] === "facebook-cards" &&
    pieces[1] === userId &&
    pieces[2] === newsId &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.png$/i.test(pieces[3] ?? "");
}