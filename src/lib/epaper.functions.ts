import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { dhakaDate, dhakaDayRange, nextRunAt, sourceDateFor } from "@/lib/epaper-layout";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

type AuthContext = { userId: string; supabase: import("@supabase/supabase-js").SupabaseClient };

/** Admin with the "epaper" permission only. */
async function assertEpaperAdmin(context: AuthContext) {
  const { data: isAdmin } = await context.supabase.rpc("is_admin", { _user_id: context.userId });
  if (!isAdmin) throw new Error("Forbidden");
  const { data: allowed } = await context.supabase.rpc("has_permission", {
    _user_id: context.userId,
    _module: "epaper",
  });
  if (!allowed) throw new Error("Forbidden");
}

/** Generates / regenerates an e-paper issue now. */
export const runEpaperGeneration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({ issueDate: z.string().regex(DATE_RE).optional() })
      .parse(input ?? {}),
  )
  .handler(async ({ data, context }) => {
    await assertEpaperAdmin(context);
    const { generateIssue } = await import("@/lib/epaper-generate");
    const outcome = await generateIssue({
      trigger: "MANUAL",
      ...(data.issueDate ? { issueDate: data.issueDate } : {}),
    });
    if (!outcome.ok) throw new Error(outcome.error);
    return outcome;
  });

const settingsSchema = z.object({
  automation_enabled: z.boolean().optional(),
  logo_url: z.string().trim().max(2048).nullable().optional(),
  page_categories: z.record(z.string(), z.array(z.string().max(120))).optional(),
});

/** Updates e-paper settings (automation toggle, masthead logo, page/category mapping). */
export const saveEpaperSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => settingsSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertEpaperAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const patch: {
      updated_at: string;
      automation_enabled?: boolean;
      logo_url?: string | null;
      page_categories?: Record<string, string[]>;
    } = { updated_at: new Date().toISOString() };
    if (data.automation_enabled !== undefined) patch["automation_enabled"] = data.automation_enabled;
    if (data.logo_url !== undefined) patch["logo_url"] = data.logo_url || null;
    if (data.page_categories !== undefined) patch["page_categories"] = data.page_categories;
    const { error } = await supabaseAdmin.from("epaper_settings").update(patch).eq("id", 1);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const templateSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(120),
  config: z.record(z.string(), z.any()),
});

/** Creates or updates an e-paper page template. */
export const saveEpaperTemplate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => templateSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertEpaperAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.id) {
      const { error } = await supabaseAdmin
        .from("epaper_templates")
        .update({ name: data.name, config: data.config, updated_at: new Date().toISOString() })
        .eq("id", data.id);
      if (error) throw new Error(error.message);
      return { id: data.id };
    }
    const { data: created, error } = await supabaseAdmin
      .from("epaper_templates")
      .insert({ name: data.name, config: data.config })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: created.id };
  });

/** Activates one template; only one can be active at a time. */
export const activateEpaperTemplate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertEpaperAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: offError } = await supabaseAdmin
      .from("epaper_templates")
      .update({ is_active: false })
      .eq("is_active", true)
      .neq("id", data.id);
    if (offError) throw new Error(offError.message);
    const { error: onError } = await supabaseAdmin
      .from("epaper_templates")
      .update({ is_active: true })
      .eq("id", data.id);
    if (onError) throw new Error(onError.message);
    return { ok: true };
  });

/** Deletes a template; the active template cannot be deleted. */
export const deleteEpaperTemplate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertEpaperAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("epaper_templates")
      .select("is_active")
      .eq("id", data.id)
      .maybeSingle();
    if (row?.is_active) throw new Error("সক্রিয় টেমপ্লেট মুছে ফেলা যাবে না — আগে অন্য একটি সক্রিয় করুন।");
    const { error } = await supabaseAdmin.from("epaper_templates").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const adSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(160),
  organization: z.string().trim().max(160).nullable().optional(),
  image_url: z.string().trim().min(1).max(2048),
  link_url: z.string().trim().max(2048).nullable().optional(),
  starts_on: z.string().regex(DATE_RE).nullable().optional(),
  ends_on: z.string().regex(DATE_RE).nullable().optional(),
  position: z.enum(["top", "bottom", "left", "right", "middle", "full"]),
  size: z.enum(["small", "medium", "large"]),
  pages: z.array(z.number().int().min(1).max(4)).max(4),
  is_active: z.boolean(),
  sort_order: z.number().int().min(0).max(999).optional(),
});

/** Creates or updates an e-paper advertisement. */
export const saveEpaperAd = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => adSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertEpaperAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const row = {
      title: data.title,
      organization: data.organization || null,
      image_url: data.image_url,
      link_url: data.link_url || null,
      starts_on: data.starts_on || null,
      ends_on: data.ends_on || null,
      position: data.position,
      size: data.size,
      pages: data.pages,
      is_active: data.is_active,
      sort_order: data.sort_order ?? 0,
      updated_at: new Date().toISOString(),
    };
    if (data.id) {
      const { error } = await supabaseAdmin.from("epaper_ads").update(row).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { id: data.id };
    }
    const { data: created, error } = await supabaseAdmin
      .from("epaper_ads")
      .insert({ ...row, created_by: context.userId })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: created.id };
  });

/** Deletes an e-paper advertisement. */
export const deleteEpaperAd = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertEpaperAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("epaper_ads").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const overridesSchema = z.object({
  issueDate: z.string().regex(DATE_RE),
  overrides: z.record(z.string().uuid(), z.number().int().min(0).max(4)),
});

/**
 * Saves manual news-to-page assignments for an issue and rebuilds it.
 * 0 = exclude from the e-paper (the news stays on the website).
 */
export const saveEpaperOverrides = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => overridesSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertEpaperAdmin(context);
    const { generateIssue } = await import("@/lib/epaper-generate");
    const first = await generateIssue({ issueDate: data.issueDate, trigger: "MANUAL" });
    if (!first.ok) throw new Error(first.error);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("epaper_issues")
      .update({ overrides: data.overrides })
      .eq("issue_date", data.issueDate);
    if (error) throw new Error(error.message);
    const rebuilt = await generateIssue({ issueDate: data.issueDate, trigger: "MANUAL" });
    if (!rebuilt.ok) throw new Error(rebuilt.error);
    return rebuilt;
  });

/** Returns protected configuration and real published stories for the selected issue date. */
export const getEpaperAdminData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ issueDate: z.string().regex(DATE_RE).optional() }).parse(input ?? {}),
  )
  .handler(async ({ data, context }) => {
    await assertEpaperAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const issueDate = data.issueDate ?? dhakaDate();
    const sourceDate = sourceDateFor(issueDate);
    const range = dhakaDayRange(sourceDate);
    const [settingsQ, templatesQ, issuesQ, runsQ, newsQ, categoriesQ, issueQ] = await Promise.all([
      supabaseAdmin.from("epaper_settings").select("*").eq("id", 1).maybeSingle(),
      supabaseAdmin.from("epaper_templates").select("id, name, config, is_active, created_at, updated_at").order("created_at"),
      supabaseAdmin.from("epaper_issues").select("issue_date, source_date, status, page_count, news_count, generated_at").order("issue_date", { ascending: false }).limit(30),
      supabaseAdmin.from("epaper_runs").select("id, issue_date, trigger, status, message, news_count, page_count, created_at").order("created_at", { ascending: false }).limit(20),
      supabaseAdmin.from("news").select("id, slug, title, published_at, reporter_name, featured_image, epaper_exclude, category:categories(name, slug)").eq("status", "PUBLISHED").gte("published_at", range.start).lte("published_at", range.end).order("published_at", { ascending: false }).limit(300),
      supabaseAdmin.from("categories").select("id, name, slug, is_active").order("sort_order"),
      supabaseAdmin.from("epaper_issues").select("overrides").eq("issue_date", issueDate).maybeSingle(),
    ]);
    for (const result of [settingsQ, templatesQ, issuesQ, runsQ, newsQ, categoriesQ, issueQ]) {
      if (result.error) throw new Error(result.error.message);
    }
    return {
      issueDate,
      sourceDate,
      nextRunAt: nextRunAt().toISOString(),
      settings: settingsQ.data,
      templates: templatesQ.data ?? [],
      issues: issuesQ.data ?? [],
      runs: runsQ.data ?? [],
      news: newsQ.data ?? [],
      categories: categoriesQ.data ?? [],
      overrides: (issueQ.data?.overrides ?? {}) as Record<string, number>,
    };
  });

/** Lists all ad placements for the protected ad manager. */
export const listEpaperAds = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertEpaperAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("epaper_ads").select("*").order("sort_order").order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });
