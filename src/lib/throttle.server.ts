import type { SupabaseClient } from "@supabase/supabase-js";

export type ThrottleState = {
  blocked: boolean;
  attempts: number;
  blocked_until: string | null;
  retry_after_seconds: number;
};

const EMPTY: ThrottleState = {
  blocked: false,
  attempts: 0,
  blocked_until: null,
  retry_after_seconds: 0,
};

/** Current progressive-block state for the caller on a given endpoint. */
export async function getThrottleState(
  supabase: SupabaseClient<any, any, any>,
  endpoint: string,
): Promise<ThrottleState> {
  try {
    const { data } = await (supabase as any).rpc("check_access_block", { _endpoint: endpoint });
    return { ...EMPTY, ...(data ?? {}) };
  } catch {
    return EMPTY;
  }
}

/** Registers one denied attempt and returns the resulting block state. */
export async function registerDeniedAttempt(
  supabase: SupabaseClient<any, any, any>,
  endpoint: string,
  windowMinutes = 10,
): Promise<ThrottleState> {
  try {
    const { data } = await (supabase as any).rpc("register_denied_attempt", {
      _endpoint: endpoint,
      _window_minutes: windowMinutes,
    });
    return { ...EMPTY, ...(data ?? {}) };
  } catch {
    return EMPTY;
  }
}

/** Clears the counters after a successful authorization. */
export async function clearThrottle(
  supabase: SupabaseClient<any, any, any>,
  endpoint: string,
): Promise<void> {
  try {
    await (supabase as any).rpc("clear_access_throttle", { _endpoint: endpoint });
  } catch {
    /* ignore */
  }
}

export function blockedMessage(state: ThrottleState) {
  const secs = Math.max(1, state.retry_after_seconds || 60);
  const mins = Math.ceil(secs / 60);
  return `Muitas tentativas de acesso negado. Tente novamente em ${mins} minuto${mins > 1 ? "s" : ""}.`;
}

/** Throws when the caller is currently blocked on this endpoint. */
export async function assertNotBlocked(
  supabase: SupabaseClient<any, any, any>,
  endpoint: string,
): Promise<void> {
  const state = await getThrottleState(supabase, endpoint);
  if (state.blocked) throw new Error(blockedMessage(state));
}