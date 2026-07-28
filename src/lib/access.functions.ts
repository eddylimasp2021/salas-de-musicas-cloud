import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { logAccessDenied } from "./access.server";

/** Called from the client when a route guard blocks the user. */
export const reportAccessDenied = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      route: string;
      reason: string;
      role?: string | null;
      tenantId?: string | null;
      room?: string | null;
    }) => input,
  )
  .handler(async ({ data, context }) => {
    await logAccessDenied(context.supabase, {
      reason: String(data.reason).slice(0, 300),
      role: data.role ?? null,
      tenantId: data.tenantId ?? null,
      room: data.room ?? null,
      route: String(data.route).slice(0, 200),
      endpoint: "route-guard",
    });
    return { logged: true };
  });
