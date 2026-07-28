import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Admin/owner approves or rejects an access request and permissions are applied automatically. */
export const reviewAccessRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { requestId: string; approve: boolean; note?: string | null }) => input,
  )
  .handler(async ({ data, context }) => {
    if (!UUID_RE.test(data.requestId)) throw new Error("Solicitação inválida.");
    const { supabase, userId } = context;

    const { data: req } = await supabase
      .from("access_requests")
      .select("id, tenant_id, user_id, requested_role, status")
      .eq("id", data.requestId)
      .maybeSingle();
    if (!req) throw new Error("Solicitação não encontrada.");
    if (req.status !== "pending") throw new Error("Esta solicitação já foi revisada.");

    const { data: isAdmin } = await supabase.rpc("has_role", {
      _user_id: userId,
      _role: "admin",
    });
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id, owner_id")
      .eq("id", req.tenant_id)
      .maybeSingle();
    const allowed = Boolean(isAdmin) || tenant?.owner_id === userId;
    if (!allowed) throw new Error("Você não pode revisar solicitações desta escola.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    if (data.approve) {
      await supabaseAdmin
        .from("tenant_members")
        .upsert(
          { tenant_id: req.tenant_id, user_id: req.user_id },
          { onConflict: "tenant_id,user_id", ignoreDuplicates: true },
        );
      const role = req.requested_role === "teacher" ? "teacher" : "student";
      await supabaseAdmin
        .from("user_roles")
        .upsert({ user_id: req.user_id, role }, { onConflict: "user_id,role", ignoreDuplicates: true });

      // Grant with expiration + SLA and record the audit trail.
      const expiresAt = new Date(Date.now() + 30 * 86400000).toISOString();
      const room = ((req as any).room ?? "*") || "*";
      await (supabaseAdmin as any).from("room_access_grants").upsert(
        {
          tenant_id: req.tenant_id,
          user_id: req.user_id,
          room,
          role,
          granted_by: userId,
          granted_at: new Date().toISOString(),
          expires_at: expiresAt,
          auto_renew: false,
          renew_days: 30,
          sla_minutes: 1440,
          status: "active",
          revoked_at: null,
          revoked_by: null,
        },
        { onConflict: "tenant_id,user_id,room" },
      );
      await (supabaseAdmin as any).from("permission_audit").insert({
        tenant_id: req.tenant_id,
        room,
        target_user_id: req.user_id,
        actor_id: userId,
        action: "grant",
        role,
        expires_at: expiresAt,
        reason: "Solicitação de acesso aprovada",
        details: { request_id: req.id },
      });
    }

    const { error } = await supabaseAdmin
      .from("access_requests")
      .update({
        status: data.approve ? "approved" : "rejected",
        reviewed_by: userId,
        reviewed_at: new Date().toISOString(),
        review_note: (data.note ?? "").slice(0, 300) || null,
      })
      .eq("id", req.id);
    if (error) throw new Error(error.message);

    const { notifyUser } = await import("./notifications.server");
    await notifyUser({
      userId: req.user_id,
      event: data.approve ? "approved" : "rejected",
      type: data.approve ? "system" : "alert",
      title: data.approve ? "Solicitação aprovada" : "Solicitação recusada",
      body: data.approve
        ? "Seu acesso foi liberado e suas permissões já foram atualizadas."
        : `Sua solicitação de acesso foi recusada.${data.note ? ` Motivo: ${data.note}` : ""}`,
      link: "/access-requests",
      metadata: { tenant_id: req.tenant_id, request_id: req.id },
    });

    return { ok: true, status: data.approve ? "approved" : "rejected" };
  });