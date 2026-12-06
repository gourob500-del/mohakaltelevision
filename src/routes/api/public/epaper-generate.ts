import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

/** Daily callback; managed scheduler authentication is verified before any database work. */
export const Route = createFileRoute("/api/public/epaper-generate")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const { generateIssue } = await import("@/lib/epaper-generate");
        const outcome = await generateIssue({ trigger: "CRON", respectAutomation: true });
        return Response.json(outcome, { status: outcome.ok ? 200 : 500 });
      },
    },
  },
});