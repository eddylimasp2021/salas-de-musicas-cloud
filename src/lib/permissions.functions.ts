import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizeRoom(code?: string | null) {
  const c = (code ?? "*").trim();
  if (!c || c === "*") return "*";
  return c.replace(/[^a-z0-9-]/gi, "-").toLowerCase().slice(0, 48) || "*";
}

async function assertCanManage(supabase: any, userId: string, tenantId: string) {
  const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (isAdmin) return true;
  const { data: tenant } = await supabase
    .from("tenants")
    .select("owner_id")
    .eq("id", tenantId)
    .maybeSingle();
  if (tenant?.owner_id === userId) return true;
  throw new Error("Você não pode gerenciar permissões desta escola.");
}

type GrantInput = {
  tenantId: string;
  userId: string;
  room?: string | null;
  role?: "student" | "teacher" | "admin";
  expiresInDays?: number | null;
  autoRenew?: boolean;
  slaMinutes?: number;
  reason?: string | null;
};

/** Grants (or updates) a room permission with expiration + SLA and writes the audit trail. */
export const grantRoomAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: GrantInput) => input)
  .handler(async ({ data, context }) => {
    if (!UUID_RE.test(data.tenantId) || !UUID_RE.test(data.userId))
      throw new Error("Escola ou usuário inválido.");
    await assertCanManage(context.supabase, context.userId, data.tenantId);

    const room = normalizeRoom(data.room);
    const days = Math.min(365, Math.max(0, Number(data.expiresInDays ?? 30)));
    const expiresAt = days > 0 ? new Date(Date.now() + days * 86400000).toISOString() : null;
    const role = data.role ?? "student";

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error } = await supabaseAdmin.from("room_access_grants").upsert(
      {
        tenant_id: data.tenantId,
        user_id: data.userId,
        room,
        role,
        granted_by: context.userId,
        granted_at: new Date().toISOString(),
        expires_at: expiresAt,
        auto_renew: Boolean(data.autoRenew),
        renew_days: days || 30,
        sla_minutes: Math.max(5, Number(data.slaMinutes ?? 1440)),
        status: "active",
        revoked_at: null,
        revoked_by: null,
      } as any,
      { onConflict: "tenant_id,user_id,room" },
    );
    if (error) throw new Error(error.message);

    await supabaseAdmin.from("tenant_members").upsert(
      { tenant_id: data.tenantId, user_id: data.userId } as any,
      { onConflict: "tenant_id,user_id", ignoreDuplicates: true },
    );

    await supabaseAdmin.from("permission_audit").insert({
      tenant_id: data.tenantId,
      room,
      target_user_id: data.userId,
      actor_id: context.userId,
      action: "grant",
      role,
      expires_at: expiresAt,
      reason: (data.reason ?? "").slice(0, 300) || null,
      details: { auto_renew: Boolean(data.autoRenew), sla_minutes: data.slaMinutes ?? 1440 },
    } as any);

    const { notifyUser } = await import("./notifications.server");
    await notifyUser({
      userId: data.userId,
      event: "grant",
      title: "Acesso concedido",
      body: `Você recebeu acesso ${role} à sala ${room === "*" ? "(todas)" : room}${
        expiresAt ? ` até ${new Date(expiresAt).toLocaleDateString("pt-BR")}` : ""
      }.`,
      link: "/access-requests",
      metadata: { tenant_id: data.tenantId, room, role },
    });

    return { ok: true, expiresAt, room };
  });

/** Revokes a room permission and records who removed it. */
export const revokeRoomAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { grantId: string; reason?: string | null }) => input)
  .handler(async ({ data, context }) => {
    if (!UUID_RE.test(data.grantId)) throw new Error("Permissão inválida.");
    const { data: grant } = await context.supabase
      .from("room_access_grants")
      .select("id, tenant_id, user_id, room, role")
      .eq("id", data.grantId)
      .maybeSingle();
    if (!grant) throw new Error("Permissão não encontrada.");
    await assertCanManage(context.supabase, context.userId, grant.tenant_id);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("room_access_grants")
      .update({
        status: "revoked",
        revoked_at: new Date().toISOString(),
        revoked_by: context.userId,
      } as any)
      .eq("id", grant.id);
    if (error) throw new Error(error.message);

    await supabaseAdmin.from("permission_audit").insert({
      tenant_id: grant.tenant_id,
      room: grant.room,
      target_user_id: grant.user_id,
      actor_id: context.userId,
      action: "revoke",
      role: grant.role,
      reason: (data.reason ?? "").slice(0, 300) || null,
    } as any);

    const { notifyUser } = await import("./notifications.server");
    await notifyUser({
      userId: grant.user_id,
      event: "revoke",
      type: "alert",
      title: "Acesso removido",
      body: `Seu acesso à sala ${grant.room === "*" ? "(todas)" : grant.room} foi removido.`,
      link: "/access-requests",
      metadata: { tenant_id: grant.tenant_id, room: grant.room },
    });

    return { ok: true };
  });

/** Renews an existing grant for more days (manual renewal within the SLA). */
export const renewRoomAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { grantId: string; days?: number }) => input)
  .handler(async ({ data, context }) => {
    if (!UUID_RE.test(data.grantId)) throw new Error("Permissão inválida.");
    const { data: grant } = await context.supabase
      .from("room_access_grants")
      .select("id, tenant_id, user_id, room, role, renew_days")
      .eq("id", data.grantId)
      .maybeSingle();
    if (!grant) throw new Error("Permissão não encontrada.");
    await assertCanManage(context.supabase, context.userId, grant.tenant_id);

    const days = Math.min(365, Math.max(1, Number(data.days ?? grant.renew_days ?? 30)));
    const expiresAt = new Date(Date.now() + days * 86400000).toISOString();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("room_access_grants")
      .update({ expires_at: expiresAt, status: "active" } as any)
      .eq("id", grant.id);
    if (error) throw new Error(error.message);

    await supabaseAdmin.from("permission_audit").insert({
      tenant_id: grant.tenant_id,
      room: grant.room,
      target_user_id: grant.user_id,
      actor_id: context.userId,
      action: "renew",
      role: grant.role,
      expires_at: expiresAt,
      reason: `Renovado por ${days} dias`,
    } as any);

    const { notifyUser } = await import("./notifications.server");
    await notifyUser({
      userId: grant.user_id,
      event: "renew",
      title: "Acesso renovado",
      body: `Seu acesso à sala ${grant.room === "*" ? "(todas)" : grant.room} vale até ${new Date(
        expiresAt,
      ).toLocaleDateString("pt-BR")}.`,
      link: "/access-requests",
      metadata: { tenant_id: grant.tenant_id, room: grant.room },
    });

    return { ok: true, expiresAt };
  });

/** Runs the expiration/auto-renew lifecycle (admins and school owners). */
export const runGrantLifecycle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    const { data: owned } = await context.supabase
      .from("tenants")
      .select("id")
      .eq("owner_id", context.userId)
      .limit(1);
    if (!isAdmin && !(owned ?? []).length)
      throw new Error("Apenas administradores podem executar a rotina de expiração.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.rpc("process_room_grant_lifecycle" as any);
    if (error) throw new Error(error.message);
    return { processed: Number(data ?? 0) };
  });