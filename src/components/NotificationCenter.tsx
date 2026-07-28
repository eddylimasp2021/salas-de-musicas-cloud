import { useEffect, useState, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Bell,
  X,
  CheckCheck,
  DollarSign,
  Users,
  Calendar,
  AlertTriangle,
  Webhook,
  Info,
} from "lucide-react";
import { Link } from "@tanstack/react-router";

// ── Types ────────────────────────────────────────────────────────────────────
export type AppNotification = {
  id: string;
  type: "payment" | "member" | "event" | "webhook" | "alert" | "system";
  title: string;
  body: string;
  read: boolean;
  created_at: string;
  link?: string;
};

// ── Icon per type ────────────────────────────────────────────────────────────
function NotifIcon({ type }: { type: AppNotification["type"] }) {
  const map = {
    payment: { Icon: DollarSign, cls: "bg-green-500/10 text-green-400" },
    member: { Icon: Users, cls: "bg-blue-500/10 text-blue-400" },
    event: { Icon: Calendar, cls: "bg-cyan-500/10 text-cyan-400" },
    webhook: { Icon: Webhook, cls: "bg-indigo-500/10 text-indigo-400" },
    alert: { Icon: AlertTriangle, cls: "bg-amber-500/10 text-amber-400" },
    system: { Icon: Info, cls: "bg-violet-500/10 text-violet-400" },
  };
  const { Icon, cls } = map[type] || map.system;
  return (
    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${cls}`}>
      <Icon className="w-4 h-4" />
    </div>
  );
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "agora";
  if (m < 60) return `${m}m atrás`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h atrás`;
  return `${Math.floor(h / 24)}d atrás`;
}

// ── Main Component ───────────────────────────────────────────────────────────
export function NotificationCenter() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const unread = notifications.filter((n) => !n.read).length;

  // ── Close on outside click ─────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  // ── Load notifications from Supabase (table: app_notifications) ────────────
  const loadNotifications = useCallback(async (uid: string) => {
    try {
      const { data } = await (supabase as any)
        .from("user_notifications")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false })
        .limit(30);

      if (data && data.length > 0) {
        setNotifications(
          data.map((n: any) => ({ ...n, read: Boolean(n.read_at) })) as AppNotification[],
        );
      } else {
        // Seed some helpful demo notifications if table is empty or missing
        setNotifications([
          {
            id: "demo-1",
            type: "system",
            title: "Bem-vindo ao Sonata!",
            body: "Explore todos os módulos da plataforma musical.",
            read: false,
            created_at: new Date().toISOString(),
          },
          {
            id: "demo-2",
            type: "payment",
            title: "Sistema de pagamentos ativo",
            body: "Configure o Stripe para receber mensalidades dos alunos.",
            read: true,
            created_at: new Date(Date.now() - 3600000).toISOString(),
          },
          {
            id: "demo-3",
            type: "event",
            title: "Agende suas primeiras aulas",
            body: "Use o módulo Agenda para criar eventos recorrentes.",
            read: true,
            created_at: new Date(Date.now() - 86400000).toISOString(),
          },
        ]);
      }
    } catch (_) {
      // Table may not exist — show helpful demos
      setNotifications([
        {
          id: "demo-1",
          type: "system",
          title: "Bem-vindo ao Sonata!",
          body: "Explore todos os módulos da plataforma musical.",
          read: false,
          created_at: new Date().toISOString(),
        },
        {
          id: "demo-2",
          type: "payment",
          title: "Sistema de pagamentos ativo",
          body: "Configure o Stripe para receber mensalidades dos alunos.",
          read: true,
          created_at: new Date(Date.now() - 3600000).toISOString(),
        },
        {
          id: "demo-3",
          type: "event",
          title: "Agende suas primeiras aulas",
          body: "Use o módulo Agenda para criar eventos recorrentes.",
          read: true,
          created_at: new Date(Date.now() - 86400000).toISOString(),
        },
      ]);
    }
  }, []);

  // ── Auth + initial load ────────────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setUserId(session.user.id);
        loadNotifications(session.user.id);
      }
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) {
        setUserId(session.user.id);
        loadNotifications(session.user.id);
      } else {
        setUserId(null);
        setNotifications([]);
      }
    });
    return () => subscription.unsubscribe();
  }, [loadNotifications]);

  // ── Supabase Realtime subscription ─────────────────────────────────────────
  useEffect(() => {
    if (!userId) return;
    let channel: any;
    try {
      channel = (supabase as any)
        .channel(`notifs-${userId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "user_notifications",
            filter: `user_id=eq.${userId}`,
          },
          (payload: any) => {
            setNotifications((prev) => [
              { ...(payload.new as any), read: Boolean(payload.new?.read_at) } as AppNotification,
              ...prev,
            ]);
          },
        )
        .subscribe();
    } catch (_) {
      /* Graceful — table may not exist */
    }
    return () => {
      if (channel) channel.unsubscribe();
    };
  }, [userId]);

  // ── Optional browser push for permission events ────────────────────────────
  useEffect(() => {
    if (!userId || typeof window === "undefined" || !("Notification" in window)) return;
    let channel: any;
    try {
      channel = (supabase as any)
        .channel(`push-${userId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "notification_deliveries",
            filter: `user_id=eq.${userId}`,
          },
          (payload: any) => {
            const row = payload.new as any;
            if (row?.channel !== "push") return;
            (window as any).__lastPushNotification = { title: row.subject, body: row.body };
            if (Notification.permission !== "granted") return;
            try {
              new Notification(row.subject ?? "Atualização de acesso", {
                body: row.body ?? "",
                tag: row.id,
              });
            } catch (_) {
              /* ignore */
            }
          },
        )
        .subscribe();
    } catch (_) {
      /* Graceful */
    }
    return () => {
      if (channel) channel.unsubscribe();
    };
  }, [userId]);

  // ── Mark single as read ────────────────────────────────────────────────────
  const markRead = useCallback(async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    if (!id.startsWith("demo-")) {
      try {
        await (supabase as any)
          .from("user_notifications")
          .update({ read_at: new Date().toISOString() })
          .eq("id", id);
      } catch (_) {}
    }
  }, []);

  // ── Mark all as read ───────────────────────────────────────────────────────
  const markAllRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (userId) {
      try {
        await (supabase as any)
          .from("user_notifications")
          .update({ read_at: new Date().toISOString() })
          .eq("user_id", userId)
          .is("read_at", null);
      } catch (_) {}
    }
  }, [userId]);

  // Don't render if not logged in
  if (!userId) return null;

  return (
    <div ref={panelRef} className="relative z-50">
      {/* Bell button */}
      <button
        id="notification-bell"
        onClick={() => setOpen((o) => !o)}
        className="relative flex items-center justify-center w-9 h-9 rounded-xl border border-border/50 bg-background/60 hover:bg-muted/40 transition-all hover:border-primary/30"
        aria-label="Notificações"
      >
        <Bell className="w-4 h-4 text-muted-foreground" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-[9px] font-bold text-white flex items-center justify-center shadow-lg animate-pulse">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {/* Notification panel */}
      {open && (
        <div className="absolute right-0 top-12 w-80 sm:w-96 bg-background/95 backdrop-blur-xl border border-border/50 rounded-2xl shadow-2xl overflow-hidden animate-slide-up">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border/30">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-primary" />
              <span className="font-semibold text-sm">Notificações</span>
              {unread > 0 && (
                <span className="text-[10px] bg-red-500/20 text-red-400 border border-red-500/20 px-1.5 py-0.5 rounded-full font-bold">
                  {unread} nova{unread > 1 ? "s" : ""}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {unread > 0 && (
                <button
                  onClick={markAllRead}
                  className="text-[10px] text-muted-foreground hover:text-primary flex items-center gap-1 transition-colors"
                >
                  <CheckCheck className="w-3 h-3" /> Marcar todas como lidas
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="max-h-[420px] overflow-y-auto divide-y divide-border/20">
            {notifications.length === 0 ? (
              <div className="py-12 text-center">
                <Bell className="w-8 h-8 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">Nenhuma notificação</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => markRead(n.id)}
                  className={`flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors hover:bg-muted/20 ${!n.read ? "bg-primary/5" : ""}`}
                >
                  <NotifIcon type={n.type} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`text-xs font-semibold leading-tight ${!n.read ? "text-foreground" : "text-muted-foreground"}`}
                      >
                        {n.title}
                      </p>
                      <span className="text-[9px] text-muted-foreground shrink-0 mt-0.5">
                        {timeAgo(n.created_at)}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                      {n.body}
                    </p>
                    {n.link && (
                      <Link
                        to={n.link as any}
                        className="text-[10px] text-primary hover:underline mt-1 inline-block"
                      >
                        Ver detalhes →
                      </Link>
                    )}
                  </div>
                  {!n.read && <div className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1" />}
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-border/30 bg-muted/10">
            <p className="text-[10px] text-muted-foreground text-center">
              Notificações em tempo real via Supabase Realtime
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
