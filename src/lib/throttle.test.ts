import { describe, expect, it, vi } from "vitest";
import {
  assertNotBlocked,
  blockedMessage,
  getThrottleState,
  registerDeniedAttempt,
} from "./throttle.server";

function client(rpcImpl: any) {
  return { rpc: vi.fn(rpcImpl) } as any;
}

describe("progressive access throttling", () => {
  it("returns the backend block state for an endpoint", async () => {
    const supabase = client(async () => ({
      data: { blocked: true, attempts: 6, blocked_until: "2030-01-01T00:00:00Z", retry_after_seconds: 90 },
    }));
    const state = await getThrottleState(supabase, "studio:authorize");
    expect(state.blocked).toBe(true);
    expect(state.attempts).toBe(6);
  });

  it("counts a denied attempt and surfaces the retry window", async () => {
    const supabase = client(async (_fn: string, args: any) => {
      expect(args._endpoint).toBe("studio:authorize");
      return { data: { blocked: false, attempts: 3, blocked_until: null, retry_after_seconds: 0 } };
    });
    const state = await registerDeniedAttempt(supabase, "studio:authorize");
    expect(state.attempts).toBe(3);
    expect(state.blocked).toBe(false);
  });

  it("never throws when the backend call fails", async () => {
    const supabase = client(async () => {
      throw new Error("network");
    });
    await expect(registerDeniedAttempt(supabase, "x")).resolves.toMatchObject({ blocked: false });
    await expect(assertNotBlocked(supabase, "x")).resolves.toBeUndefined();
  });

  it("blocks the caller while the window is open", async () => {
    const supabase = client(async () => ({
      data: { blocked: true, attempts: 11, blocked_until: "2030-01-01T00:00:00Z", retry_after_seconds: 300 },
    }));
    await expect(assertNotBlocked(supabase, "studio:authorize")).rejects.toThrow(/Muitas tentativas/);
  });

  it("formats the wait time in minutes", () => {
    expect(
      blockedMessage({ blocked: true, attempts: 5, blocked_until: null, retry_after_seconds: 90 }),
    ).toContain("2 minutos");
  });
});