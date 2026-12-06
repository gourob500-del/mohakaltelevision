import { createFileRoute } from "@tanstack/react-router";
import { FACEBOOK_CALLBACK_PATH, FACEBOOK_GRAPH_VERSION } from "@/lib/facebook";

const GRAPH = `https://graph.facebook.com/${FACEBOOK_GRAPH_VERSION}`;

type TokenResult = { access_token?: string; expires_in?: number; error?: { message?: string } };
type UserResult = { id?: string; name?: string; error?: { message?: string } };
type PageResult = {
  id: string;
  name: string;
  category?: string;
  access_token: string;
};

export const Route = createFileRoute("/api/public/facebook-callback")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const requestUrl = new URL(request.url);
        const state = requestUrl.searchParams.get("state");
        if (!state || state.length > 200) return failedRedirect(request.url);

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: stateRow, error: stateError } = await supabaseAdmin
          .from("facebook_oauth_states")
          .delete()
          .eq("state", state)
          .gt("expires_at", new Date().toISOString())
          .select("admin_user_id")
          .maybeSingle();
        if (stateError || !stateRow) return failedRedirect(request.url);
        if (requestUrl.searchParams.get("error") || !requestUrl.searchParams.get("code")) {
          return failedRedirect(request.url, "cancelled");
        }

        try {
          const { data: isAdmin, error: roleError } = await supabaseAdmin.rpc("is_admin", {
            _user_id: stateRow.admin_user_id,
          });
          const { data: profile, error: profileError } = await supabaseAdmin
            .from("profiles")
            .select("status")
            .eq("id", stateRow.admin_user_id)
            .maybeSingle();
          if (roleError || profileError || !isAdmin || profile?.status !== "ACTIVE") {
            return failedRedirect(request.url);
          }

          const appId = process.env["FACEBOOK_APP_ID"];
          const appSecret = process.env["FACEBOOK_APP_SECRET"];
          const code = requestUrl.searchParams.get("code");
          if (!appId || !appSecret || !code) return failedRedirect(request.url);
          const redirectUri = new URL(FACEBOOK_CALLBACK_PATH, request.url).href;
          const shortToken = await requestToken({
            client_id: appId,
            client_secret: appSecret,
            redirect_uri: redirectUri,
            code,
          });
          const longToken = await requestToken({
            grant_type: "fb_exchange_token",
            client_id: appId,
            client_secret: appSecret,
            fb_exchange_token: shortToken.access_token ?? "",
          });
          if (!longToken.access_token) throw new Error("Facebook account token is missing");

          const userUrl = new URL(`${GRAPH}/me`);
          userUrl.search = new URLSearchParams({ fields: "id,name", access_token: longToken.access_token }).toString();
          const userResponse = await fetch(userUrl, { signal: AbortSignal.timeout(20_000) });
          const user = (await userResponse.json().catch(() => null)) as UserResult | null;
          if (!userResponse.ok || !user?.id || !user.name) throw new Error("Facebook account lookup failed");

          const pageRows = await listManagedPages(longToken.access_token);
          const tokenExpiry = typeof longToken.expires_in === "number"
            ? new Date(Date.now() + longToken.expires_in * 1000).toISOString()
            : null;
          const { data: account, error: accountError } = await supabaseAdmin
            .from("facebook_accounts")
            .upsert({
              facebook_user_id: user.id,
              name: user.name,
              access_token: longToken.access_token,
              token_expires_at: tokenExpiry,
              connected_by: stateRow.admin_user_id,
              updated_at: new Date().toISOString(),
            }, { onConflict: "facebook_user_id" })
            .select("id")
            .single();
          if (accountError || !account) throw new Error("Facebook account could not be saved");

          if (pageRows.length > 0) {
            const { error: pagesError } = await supabaseAdmin.from("facebook_pages").upsert(
              pageRows.map((page) => ({
                page_id: page.id,
                account_id: account.id,
                name: page.name,
                category: page.category ?? null,
                access_token: page.access_token,
                updated_at: new Date().toISOString(),
              })),
              { onConflict: "page_id" },
            );
            if (pagesError) throw new Error("Facebook pages could not be saved");
          }
          const success = new URL("/admin/facebook?connected=1", request.url);
          success.searchParams.set("pages", String(pageRows.length));
          return Response.redirect(success, 302);
        } catch {
          return failedRedirect(request.url);
        }
      },
    },
  },
});

async function requestToken(params: Record<string, string>): Promise<TokenResult> {
  const url = new URL(`${GRAPH}/oauth/access_token`);
  url.search = new URLSearchParams(params).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  const body = (await response.json().catch(() => null)) as TokenResult | null;
  if (!response.ok || !body?.access_token) throw new Error(body?.error?.message ?? "Facebook token exchange failed");
  return body;
}

async function listManagedPages(userToken: string): Promise<PageResult[]> {
  const firstUrl = new URL(`${GRAPH}/me/accounts`);
  firstUrl.search = new URLSearchParams({
    fields: "id,name,category,access_token",
    limit: "100",
    access_token: userToken,
  }).toString();
  let nextUrl: string | null = firstUrl.href;
  const pages: PageResult[] = [];
  while (nextUrl && pages.length < 500) {
    const current = new URL(nextUrl);
    if (current.hostname !== "graph.facebook.com") throw new Error("Unexpected Facebook pagination host");
    const response = await fetch(current, { signal: AbortSignal.timeout(20_000) });
    const body = (await response.json().catch(() => null)) as {
      data?: PageResult[];
      paging?: { next?: string };
      error?: { message?: string };
    } | null;
    if (!response.ok || !body || body.error) throw new Error(body?.error?.message ?? "Facebook page lookup failed");
    pages.push(...(body.data ?? []).filter((page) => page.id && page.name && page.access_token));
    nextUrl = body.paging?.next ?? null;
  }
  return pages;
}

function failedRedirect(requestUrl: string, state: "cancelled" | "failed" = "failed") {
  return Response.redirect(new URL(`/admin/facebook?oauth=${state}`, requestUrl), 302);
}