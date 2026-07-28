import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const authorizeStudioRoom = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { tenantId: string; roomCode: string }) => input)
  .handler(async ({ data, context }) => {
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const { supabase, userId } = context;

    if (!UUID_RE.test(data.tenantId)) {
      throw new Error("Escola inválida para iniciar a transmissão.");
    }
    const code =
      data.roomCode
        .replace(/[^a-z0-9-]/gi, "-")
        .toLowerCase()
        .slice(0, 48) || "room-1";

    const [{ data: isAdmin }, { data: isTeacher }] = await Promise.all([
      supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
      supabase.rpc("has_role", { _user_id: userId, _role: "teacher" }),
    ]);

    // RLS-scoped reads: the caller only sees tenants/memberships they may see.
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id, owner_id")
      .eq("id", data.tenantId)
      .maybeSingle();
    const { data: member } = await supabase
      .from("tenant_members")
      .select("id")
      .eq("tenant_id", data.tenantId)
      .eq("user_id", userId)
      .maybeSingle();

    const isOwner = tenant?.owner_id === userId;
    const canJoin = Boolean(isAdmin) || isOwner || Boolean(member);
    if (!canJoin) {
      throw new Error("Você não tem permissão para acessar as salas desta escola.");
    }
    const canHost = Boolean(isAdmin) || isOwner || Boolean(isTeacher);
    if (!canHost) {
      throw new Error("Apenas professores e administradores podem transmitir ao vivo.");
    }

    // Topic is tenant-prefixed so the realtime RLS policy can validate membership.
    return {
      topic: `${data.tenantId}:studio:${code}`,
      canHost,
      role: isAdmin ? "admin" : isTeacher || isOwner ? "teacher" : "student",
    };
  });
