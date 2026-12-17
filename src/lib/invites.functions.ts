import { createServerFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type InviteRow = {
  id: string;
  tenant_id: string;
  code: string;
  email: string | null;
  role: string;
  status: string;
  max_uses: number | null;
  used_count: number | null;
  expires_at: string | null;
};

type SchoolSummary = {
  id: string;
  name: string;
  slug: string;
  theme_color: string | null;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const adminDb = supabaseAdmin as unknown as { from: (table: string) => any };

/** Looks up an invite by code on the server (bypasses tenants RLS when service role is configured). */
export const lookupSchoolInvite = createServerFn({ method: "POST" })
  .inputValidator((input: { code: string }) => input)
  .handler(async ({ data }) => {
    const code = String(data.code ?? "").trim();
    if (!code || code === "undefined" || code === "null") {
      return {
        status: "invalid" as const,
        invite: null,
        school: null,
        isExpired: false,
      };
    }

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.SUPABASE_URL) {
      return {
        status: "fallback" as const,
        invite: null,
        school: null,
        isExpired: false,
      };
    }

    try {
      const { data: inv, error } = (await adminDb
        .from("school_invites")
        .select("id, tenant_id, code, email, role, status, max_uses, used_count, expires_at")
        .eq("code", code)
        .maybeSingle()) as { data: InviteRow | null; error: unknown };

      if (error || !inv) {
        return {
          status: "invalid" as const,
          invite: null,
          school: null,
          isExpired: false,
        };
      }

      const isExpired = inv.expires_at ? new Date(inv.expires_at).getTime() < Date.now() : false;

      const { data: school } = (await adminDb
        .from("tenants")
        .select("id, name, slug, theme_color")
        .eq("id", inv.tenant_id)
        .maybeSingle()) as { data: SchoolSummary | null };

      return {
        status: "found" as const,
        invite: inv,
        school: school ?? null,
        isExpired,
      };
    } catch {
      return {
        status: "fallback" as const,
        invite: null,
        school: null,
        isExpired: false,
      };
    }
  });

/** Accepts an invite for the authenticated user, updating membership and invite usage. */
export const acceptSchoolInviteServer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { code: string }) => input)
  .handler(async ({ data, context }) => {
    const code = String(data.code ?? "").trim();
    if (!code || code === "undefined" || code === "null") {
      throw new Error("Código de convite inválido.");
    }

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.SUPABASE_URL) {
      return { fallback: true as const };
    }

    const { data: inv, error } = (await adminDb
      .from("school_invites")
      .select("*")
      .eq("code", code)
      .maybeSingle()) as { data: InviteRow | null; error: unknown };

    if (error || !inv) return { fallback: false as const, error: "Convite inválido." };
    if (inv.status === "revoked") return { fallback: false as const, error: "Convite revogado." };
    if (inv.expires_at && new Date(inv.expires_at).getTime() < Date.now()) {
      return { fallback: false as const, error: "Convite expirado." };
    }
    if ((inv.used_count || 0) >= (inv.max_uses || 1)) {
      return { fallback: false as const, error: "Convite esgotado." };
    }

    if (inv.email) {
      const claimEmail =
        typeof context.claims?.email === "string" ? context.claims.email : undefined;
      const userEmail = claimEmail ?? (await context.supabase.auth.getUser()).data.user?.email;
      if (!userEmail || userEmail.toLowerCase() !== inv.email.trim().toLowerCase()) {
        return {
          fallback: false as const,
          error: `Este convite é exclusivo para o e-mail ${inv.email}.`,
        };
      }
    }

    const { error: memberError } = (await adminDb
      .from("tenant_members")
      .insert([{ tenant_id: inv.tenant_id, user_id: context.userId }])) as {
      error: { code?: string } | null;
    };

    if (memberError && memberError.code !== "23505") {
      throw new Error("Erro ao vincular aluno à escola.");
    }

    if (!memberError) {
      await adminDb
        .from("user_roles")
        .upsert([{ user_id: context.userId, role: inv.role || "student" }], {
          onConflict: "user_id",
        });

      const nextUsed = (inv.used_count || 0) + 1;
      await adminDb
        .from("school_invites")
        .update({
          used_count: nextUsed,
          used_by: context.userId,
          used_at: new Date().toISOString(),
          status: nextUsed >= (inv.max_uses || 1) ? "used" : "active",
        })
        .eq("id", inv.id);
    }

    const { data: school } = (await adminDb
      .from("tenants")
      .select("id, name, slug, theme_color")
      .eq("id", inv.tenant_id)
      .maybeSingle()) as { data: SchoolSummary | null };

    return {
      fallback: false as const,
      error: null,
      school: school ?? null,
      role: inv.role || "student",
    };
  });
