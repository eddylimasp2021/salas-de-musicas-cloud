import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BellRing, Mail, Send, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/RequireAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  getMyNotificationPrefs,
  saveMyNotificationPrefs,
  getEmailProviderSettings,
  saveEmailProviderSettings,
  sendTestNotification,
  listMyDeliveries,
  type NotificationPrefs,
} from "@/lib/notifications.functions";

export const Route = createFileRoute("/notification-settings")({
  component: () => (
    <RequireAuth>
      <NotificationSettingsPage />
    </RequireAuth>
  ),
  head: () => ({
    meta: [
      { title: "Notificações de permissões | Salas de Aula Online" },
      {
        name: "description",
        content:
          "Configure e-mail e push para aprovações, recusas, expirações e renovações de acesso às salas.",
      },
      { property: "og:title", content: "Notificações de permissões" },
      {
        property: "og:description",
        content: "Provedor de e-mail, teste de envio e preferências de push por evento.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const EVENT_LABELS: Record<string, string> = {
  approved: "Solicitação aprovada",
  rejected: "Solicitação recusada",
  grant: "Acesso concedido",
  renew: "Acesso renovado",
  expire: "Acesso expirado",
  revoke: "Acesso removido",
};

function NotificationSettingsPage() {
  const [prefs, setPrefs] = useState<NotificationPrefs | null>(null);
  const [provider, setProvider] = useState<any>(null);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [testEmail, setTestEmail] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    const [p, d] = await Promise.all([
      getMyNotificationPrefs({ data: {} } as any).catch(() => null),
      listMyDeliveries({ data: {} } as any).catch(() => []),
    ]);
    setPrefs(p as NotificationPrefs | null);
    setDeliveries((d as any[]) ?? []);
    getEmailProviderSettings({ data: {} } as any)
      .then(setProvider)
      .catch(() => setProvider(null));
  };

  useEffect(() => {
    refresh();
  }, []);

  const savePrefs = async (next: NotificationPrefs) => {
    setPrefs(next);
    try {
      if (next.push_enabled && typeof Notification !== "undefined") {
        const perm = await Notification.requestPermission();
        if (perm !== "granted")
          toast.warning("O navegador bloqueou as notificações push. Libere nas permissões do site.");
      }
      await saveMyNotificationPrefs({ data: next });
      toast.success("Preferências salvas.");
    } catch (e: any) {
      toast.error(e?.message ?? "Não foi possível salvar.");
    }
  };

  const saveProvider = async () => {
    setBusy(true);
    try {
      await saveEmailProviderSettings({ data: provider });
      toast.success("Provedor de e-mail atualizado.");
    } catch (e: any) {
      toast.error(e?.message ?? "Erro ao salvar provedor.");
    } finally {
      setBusy(false);
    }
  };

  const sendTest = async () => {
    setBusy(true);
    try {
      const res: any = await sendTestNotification({ data: { email: testEmail } });
      toast.success(
        `Teste disparado — e-mail: ${res.email ? "sim" : "desativado"}, push: ${res.push ? "sim" : "desativado"}.`,
      );
      refresh();
    } catch (e: any) {
      toast.error(e?.message ?? "Falha no envio de teste.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6" data-testid="notification-settings">
      <header className="mb-8">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          <BellRing className="h-6 w-6 text-primary" /> Notificações de permissões
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Escolha como receber avisos de aprovações, recusas, concessões, renovações, expirações e
          revogações de acesso às salas.
        </p>
      </header>

      <section className="mb-8 rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-4 text-lg font-medium">Minhas preferências</h2>
        {!prefs ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="pref-email">Receber por e-mail</Label>
              <Switch
                id="pref-email"
                data-testid="pref-email"
                checked={prefs.email_enabled}
                onCheckedChange={(v) => savePrefs({ ...prefs, email_enabled: v })}
              />
            </div>
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="pref-push">Receber push no navegador (opcional)</Label>
              <Switch
                id="pref-push"
                data-testid="pref-push"
                checked={prefs.push_enabled}
                onCheckedChange={(v) => savePrefs({ ...prefs, push_enabled: v })}
              />
            </div>
            <div className="rounded-xl border border-border p-4">
              <p className="mb-3 text-sm text-muted-foreground">Eventos</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {Object.keys(EVENT_LABELS).map((k) => (
                  <div key={k} className="flex items-center justify-between gap-3">
                    <Label htmlFor={`ev-${k}`} className="text-sm font-normal">
                      {EVENT_LABELS[k]}
                    </Label>
                    <Switch
                      id={`ev-${k}`}
                      data-testid={`ev-${k}`}
                      checked={prefs.events[k] !== false}
                      onCheckedChange={(v) =>
                        savePrefs({ ...prefs, events: { ...prefs.events, [k]: v } })
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {provider && (
        <section className="mb-8 rounded-2xl border border-dashed border-amber-500/50 bg-amber-500/5 p-5" data-testid="domain-card">
          <h2 className="mb-1 flex items-center gap-2 text-lg font-medium">
            <Mail className="h-5 w-5 text-amber-500" /> Domínio de e-mail (SPF, DKIM e remetente)
          </h2>
          <p className="text-sm text-muted-foreground">
            Status: <span className="font-medium text-amber-500">pendente de configuração</span>. Os
            templates premium de permissões já estão prontos e são registrados no histórico, mas o
            envio real só começa quando um domínio próprio for verificado (registros SPF e DKIM
            criados automaticamente na delegação do subdomínio, ex.: <code>avisos.suaescola.com.br</code>).
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Enquanto isso, notificações in-app e push continuam funcionando normalmente.</li>
            <li>Os e-mails ficam com status <strong>skipped</strong> no histórico abaixo, sem perda de dados.</li>
            <li>Ao verificar o domínio, basta preencher o remetente aqui embaixo — nada mais precisa mudar.</li>
          </ul>
        </section>
      )}

      {provider && (
        <section className="mb-8 rounded-2xl border border-border bg-card p-5" data-testid="provider-card">
          <h2 className="mb-1 flex items-center gap-2 text-lg font-medium">
            <Mail className="h-5 w-5 text-primary" /> Provedor de e-mail
          </h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Área exclusiva de administradores. O envio só é concluído com um domínio de e-mail
            verificado para o remetente escolhido.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="provider">Provedor</Label>
              <select
                id="provider"
                data-testid="provider-select"
                className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={provider.provider}
                onChange={(e) => setProvider({ ...provider, provider: e.target.value })}
              >
                <option value="lovable">Infraestrutura da plataforma</option>
                <option value="resend">Resend</option>
                <option value="brevo">Brevo</option>
              </select>
            </div>
            <div>
              <Label htmlFor="from-name">Nome do remetente</Label>
              <Input
                id="from-name"
                className="mt-1"
                value={provider.from_name ?? ""}
                onChange={(e) => setProvider({ ...provider, from_name: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="from-email">E-mail do remetente</Label>
              <Input
                id="from-email"
                className="mt-1"
                placeholder="avisos@suaescola.com.br"
                value={provider.from_email ?? ""}
                onChange={(e) => setProvider({ ...provider, from_email: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="reply-to">Responder para</Label>
              <Input
                id="reply-to"
                className="mt-1"
                value={provider.reply_to ?? ""}
                onChange={(e) => setProvider({ ...provider, reply_to: e.target.value })}
              />
            </div>
            <div className="flex items-center justify-between gap-4 sm:col-span-2">
              <Label htmlFor="notif-on">Notificações por e-mail ativas para toda a plataforma</Label>
              <Switch
                id="notif-on"
                checked={provider.notifications_enabled}
                onCheckedChange={(v) => setProvider({ ...provider, notifications_enabled: v })}
              />
            </div>
          </div>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
            <Button onClick={saveProvider} disabled={busy}>
              <ShieldCheck className="mr-2 h-4 w-4" /> Salvar provedor
            </Button>
            <div className="flex-1">
              <Label htmlFor="test-email">Testar envio para</Label>
              <Input
                id="test-email"
                data-testid="test-email"
                className="mt-1"
                placeholder="usuario@exemplo.com (vazio = você)"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
              />
            </div>
            <Button variant="outline" onClick={sendTest} disabled={busy} data-testid="send-test">
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
              Enviar teste
            </Button>
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-4 text-lg font-medium">Histórico de envios</h2>
        {deliveries.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum envio registrado ainda.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm" data-testid="deliveries-table">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Quando</th>
                  <th className="py-2 pr-4">Evento</th>
                  <th className="py-2 pr-4">Canal</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Tentativas</th>
                  <th className="py-2 pr-4">Próxima tentativa</th>
                  <th className="py-2">Detalhe</th>
                </tr>
              </thead>
              <tbody>
                {deliveries.map((d) => (
                  <tr key={d.id} className="border-t border-border/60">
                    <td className="py-2 pr-4 whitespace-nowrap">
                      {new Date(d.created_at).toLocaleString("pt-BR")}
                    </td>
                    <td className="py-2 pr-4">{EVENT_LABELS[d.event] ?? d.event}</td>
                    <td className="py-2 pr-4">{d.channel === "email" ? "E-mail" : "Push"}</td>
                    <td className="py-2 pr-4">{d.status}</td>
                    <td className="py-2 pr-4 whitespace-nowrap">
                      {d.channel === "email" ? `${d.attempts ?? 0}/${d.max_attempts ?? 5}` : "—"}
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap text-muted-foreground">
                      {d.next_attempt_at ? new Date(d.next_attempt_at).toLocaleString("pt-BR") : "—"}
                    </td>
                    <td className="py-2 text-muted-foreground">{d.error ?? d.to_email ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}