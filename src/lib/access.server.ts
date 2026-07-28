import type { SupabaseClient } from "@supabase/supabase-js";

export type DeniedParams = {
  reason: string;
  role?: string | null;
  tenantId?: string | null;
  room?: string | null;
  route?: string | null;
  endpoint?: string | null;
  details?: Record<string, unknown>;
};

/** Records a denied access attempt. Never throws — logging must not break the flow. */
export async function logAccessDenied(
  supabase: SupabaseClient<any, any, any>,
  p: DeniedParams,
): Promise<void> {
  try {
    await (supabase as any).rpc("log_access_denied", {
      _reason: p.reason,
      _role: p.role ?? null,
      _tenant_id: p.tenantId ?? null,
      _room: p.room ?? null,
      _route: p.route ?? null,
      _endpoint: p.endpoint ?? null,
      _details: p.details ?? {},
    });
  } catch {
    /* swallow */
  }
}
