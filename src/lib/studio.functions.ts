import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { logAccessDenied } from "./access.server";
import {
  assertNotBlocked,
  clearThrottle,
  registerDeniedAttempt,
  registerDeniedAttemptForTenant,
  getThrottleState,
  blockedMessage,
} from "./throttle.server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizeRoom(code: string) {
  return (
    code
      .replace(/[^a-z0-9-]/gi, "-")
      .toLowerCase()
      .slice(0, 48) || "room-1"
  );
}

type Ctx = { supabase: any; userId: string };

/** Resolves the caller's effective permissions for a school. */
async function resolveAccess(context: Ctx, tenantId: string) {
  const { supabase, userId } = context;
  const [{ data: isAdmin }, { data: isTeacher }] = await Promise.all([
    supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
    supabase.rpc("has_role", { _user_id: userId, _role: "teacher" }),
  ]);
  const { data: tenant } = await supabase
    .from("tenants")
    .select("id, owner_id")
    .eq("id", tenantId)
    .maybeSingle();
  const { data: member } = await supabase
    .from("tenant_members")
    .select("id")
    .eq("tenant_id", tenantId)
    .eq("user_id", userId)
    .maybeSingle();

  const isOwner = tenant?.owner_id === userId;
  const isMember = Boolean(member) || isOwner;
  const role = isAdmin ? "admin" : isTeacher || isOwner ? "teacher" : "student";
  return {
    role,
    isAdmin: Boolean(isAdmin),
    isOwner,
    isMember,
    canJoin: Boolean(isAdmin) || isMember,
    canHost: Boolean(isAdmin) || isOwner || Boolean(isTeacher),
  };
}

export const authorizeStudioRoom = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { tenantId: string; roomCode: string; join?: boolean }) => input)
  .handler(async ({ data, context }) => {
    if (!UUID_RE.test(data.tenantId)) throw new Error("Escola inválida para iniciar a transmissão.");
    const code = normalizeRoom(data.roomCode);
    await assertNotBlocked(context.supabase, "studio:authorize");
    const acc = await resolveAccess(context as Ctx, data.tenantId);

    const deny = async (reason: string) => {
      await logAccessDenied(context.supabase, {
        reason,
        role: acc.role,
        tenantId: data.tenantId,
        room: code,
        route: "/studio",
        endpoint: "authorizeStudioRoom",
        details: { join: Boolean(data.join) },
      });
      const state = await registerDeniedAttemptForTenant(
        context.supabase,
        "studio:authorize",
        data.tenantId,
        code,
      );
      throw new Error(state.blocked ? `${reason} ${blockedMessage(state)}` : reason);
    };

    if (!acc.canJoin) await deny("Você não tem permissão para acessar as salas desta escola.");
    // Joining as viewer is allowed for members; hosting requires teacher/admin/owner.
    if (!data.join && !acc.canHost)
      await deny("Apenas professores e administradores podem transmitir ao vivo.");

    await clearThrottle(context.supabase, "studio:authorize");

    return {
      topic: `${data.tenantId}:studio:${code}`,
      canHost: acc.canHost,
      role: acc.role,
    };
  });

/** Validates chat/message publication inside a studio room. */
export const sendStudioMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { tenantId: string; roomCode: string; text: string }) => input)
  .handler(async ({ data, context }) => {
    if (!UUID_RE.test(data.tenantId)) throw new Error("Escola inválida.");
    const code = normalizeRoom(data.roomCode);
    const text = String(data.text ?? "").trim().slice(0, 1000);
    if (!text) throw new Error("Mensagem vazia.");

    const acc = await resolveAccess(context as Ctx, data.tenantId);
    await assertNotBlocked(context.supabase, "studio:message");
    if (!acc.canJoin) {
      const reason = "Você não participa desta escola e não pode enviar mensagens na sala.";
      await logAccessDenied(context.supabase, {
        reason,
        role: acc.role,
        tenantId: data.tenantId,
        room: code,
        route: "/studio",
        endpoint: "sendStudioMessage",
      });
      const state = await registerDeniedAttempt(context.supabase, "studio:message");
      throw new Error(state.blocked ? `${reason} ${blockedMessage(state)}` : reason);
    }

    const { data: profile } = await context.supabase
      .from("profiles")
      .select("display_name")
      .eq("id", context.userId)
      .maybeSingle();

    return {
      topic: `${data.tenantId}:studio:${code}`,
      payload: {
        user: profile?.display_name || "Usuário",
        text,
        role: acc.role,
        time: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      },
    };
  });

/** Current progressive-block state for the studio endpoints (used by the countdown UI). */
export const getStudioBlockState = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [authorize, message, realtime] = await Promise.all([
      getThrottleState(context.supabase, "studio:authorize"),
      getThrottleState(context.supabase, "studio:message"),
      getThrottleState(context.supabase, "studio:realtime"),
    ]);
    const worst = [authorize, message, realtime].reduce((a, b) =>
      (b.retry_after_seconds || 0) > (a.retry_after_seconds || 0) ? b : a,
    );
    return { ...worst, endpoints: { authorize, message, realtime } };
  });

/**
 * Rate limits the realtime/streaming connection itself: the client reports a
 * refused LiveKit/Socket.IO-style channel handshake and it counts as a denial.
 */
export const reportStreamDenied = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { tenantId: string; roomCode: string; reason?: string }) => input)
  .handler(async ({ data, context }) => {
    if (!UUID_RE.test(data.tenantId)) throw new Error("Escola inválida.");
    const code = normalizeRoom(data.roomCode);
    const reason = String(data.reason ?? "Conexão de transmissão negada").slice(0, 300);
    await logAccessDenied(context.supabase, {
      reason,
      tenantId: data.tenantId,
      room: code,
      route: "/studio",
      endpoint: "realtime-channel",
    });
    const state = await registerDeniedAttemptForTenant(
      context.supabase,
      "studio:realtime",
      data.tenantId,
      code,
    );
    return { ...state, message: state.blocked ? blockedMessage(state) : reason };
  });
