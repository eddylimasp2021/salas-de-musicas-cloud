import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Calendar as CalendarIcon,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Plus,
  Video,
  BookOpen,
  X,
  Clock,
  Trash2,
  Users,
} from "lucide-react";

export const Route = createFileRoute("/calendar")({
  component: CalendarPage,
});

interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  start_time: string;
  end_time: string;
  type: string;
  tenant_id: string;
  created_by?: string;
}

const EVENT_TYPES = [
  { value: "live_class", label: "Aula ao Vivo", icon: Video, color: "bg-blue-500" },
  { value: "course", label: "Curso", icon: BookOpen, color: "bg-purple-500" },
  { value: "group_call", label: "Chamada em Grupo", icon: Users, color: "bg-green-500" },
  { value: "other", label: "Outro", icon: CalendarIcon, color: "bg-amber-500" },
];

function getEventColor(type: string) {
  return EVENT_TYPES.find((t) => t.value === type)?.color ?? "bg-primary";
}

function getEventLabel(type: string) {
  return EVENT_TYPES.find((t) => t.value === type)?.label ?? type;
}

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MONTHS = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

function CalendarPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [role, setRole] = useState("student");
  const [today] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [showModal, setShowModal] = useState(false);

  // New event form
  const [form, setForm] = useState({
    title: "",
    description: "",
    type: "live_class",
    start_time: "",
    end_time: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    init();
  }, []);

  const init = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      navigate({ to: "/auth" });
      return;
    }

    const { data: r } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", session.user.id)
      .maybeSingle();
    let currentRole = r?.role || "student";
    if (session.user.email === "eddylimainformatica@gmail.com") currentRole = "admin";
    setRole(currentRole);

    // Resolve tenant
    let tid: string | null = null;
    const { data: mySchools } = await supabase
      .from("tenant_members")
      .select("tenant_id")
      .eq("user_id", session.user.id)
      .limit(1);
    if (mySchools && mySchools.length > 0) {
      tid = mySchools[0].tenant_id;
    } else if (currentRole === "teacher" || currentRole === "admin") {
      const { data: owned } = await supabase
        .from("tenants")
        .select("id")
        .eq("owner_id", session.user.id)
        .limit(1);
      if (owned && owned.length > 0) tid = owned[0].id;
    }
    setTenantId(tid);

    if (tid) await fetchEvents(tid);
    setLoading(false);
  };

  const fetchEvents = async (tid: string) => {
    const { data, error } = await (supabase as any)
      .from("calendar_events")
      .select("*")
      .eq("tenant_id", tid)
      .order("start_time", { ascending: true });
    if (error) {
      console.error(error);
      return;
    }
    setEvents(data || []);
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantId || !form.title || !form.start_time || !form.end_time) {
      toast.error("Preencha todos os campos obrigatórios.");
      return;
    }
    if (new Date(form.end_time) <= new Date(form.start_time)) {
      toast.error("O horário de fim deve ser após o início.");
      return;
    }
    setSaving(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const { error } = await (supabase as any).from("calendar_events").insert([
      {
        tenant_id: tenantId,
        title: form.title,
        description: form.description,
        type: form.type,
        start_time: form.start_time,
        end_time: form.end_time,
        created_by: session?.user.id,
      },
    ]);
    if (error) {
      toast.error("Erro ao criar evento: " + error.message);
    } else {
      toast.success("Evento criado com sucesso!");
      setForm({ title: "", description: "", type: "live_class", start_time: "", end_time: "" });
      setShowModal(false);
      if (tenantId) await fetchEvents(tenantId);
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Deseja excluir este evento?")) return;
    const { error } = await (supabase as any).from("calendar_events").delete().eq("id", id);
    if (error) {
      toast.error("Erro ao excluir: " + error.message);
      return;
    }
    toast.success("Evento excluído.");
    setEvents((ev) => ev.filter((e) => e.id !== id));
  };

  // --- Calendar Grid Helpers ---
  const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
  const endOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
  const startPad = startOfMonth.getDay();
  const totalCells = startPad + endOfMonth.getDate();
  const totalRows = Math.ceil(totalCells / 7);

  const getEventsForDay = (day: number) => {
    return events.filter((e) => {
      const d = new Date(e.start_time);
      return (
        d.getFullYear() === currentMonth.getFullYear() &&
        d.getMonth() === currentMonth.getMonth() &&
        d.getDate() === day
      );
    });
  };

  const selectedDayEvents = selectedDay
    ? events.filter((e) => {
        const d = new Date(e.start_time);
        return (
          d.getFullYear() === selectedDay.getFullYear() &&
          d.getMonth() === selectedDay.getMonth() &&
          d.getDate() === selectedDay.getDate()
        );
      })
    : [];

  const upcomingEvents = events.filter((e) => new Date(e.start_time) >= today).slice(0, 5);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Carregando agenda...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 backdrop-blur-xl sticky top-0 z-40 bg-background/60">
        <div className="mx-auto max-w-7xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/dashboard">
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 glow">
              <CalendarIcon className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold leading-none tracking-tight">
                Agenda & Calendário
              </h1>
              <p className="text-xs text-muted-foreground mt-1">Sincronização de aulas ao vivo</p>
            </div>
          </div>
          {(role === "teacher" || role === "admin") && (
            <Button onClick={() => setShowModal(true)} className="rounded-full shadow-glow gap-2">
              <Plus className="h-4 w-4" /> Nova Aula
            </Button>
          )}
        </div>
      </header>

      <main
        className="mx-auto max-w-7xl px-4 py-8 animate-slide-up"
        style={{ animationDelay: "0.1s" }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Calendar */}
          <div className="lg:col-span-2 glass-panel rounded-3xl p-6">
            {/* Month Navigation */}
            <div className="flex items-center justify-between mb-6">
              <Button
                variant="ghost"
                size="icon"
                onClick={() =>
                  setCurrentMonth(
                    new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1),
                  )
                }
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
              <h2 className="font-display text-xl font-bold">
                {MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}
              </h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={() =>
                  setCurrentMonth(
                    new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1),
                  )
                }
              >
                <ChevronRight className="h-5 w-5" />
              </Button>
            </div>

            {/* Weekday headers */}
            <div className="grid grid-cols-7 mb-2">
              {WEEKDAYS.map((d) => (
                <div
                  key={d}
                  className="text-center text-xs font-semibold text-muted-foreground py-1"
                >
                  {d}
                </div>
              ))}
            </div>

            {/* Day cells */}
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: totalRows * 7 }).map((_, idx) => {
                const dayNumber = idx - startPad + 1;
                const isValid = dayNumber >= 1 && dayNumber <= endOfMonth.getDate();
                const isToday =
                  isValid &&
                  dayNumber === today.getDate() &&
                  currentMonth.getMonth() === today.getMonth() &&
                  currentMonth.getFullYear() === today.getFullYear();
                const dayEvents = isValid ? getEventsForDay(dayNumber) : [];
                const isSelected =
                  selectedDay &&
                  isValid &&
                  selectedDay.getDate() === dayNumber &&
                  selectedDay.getMonth() === currentMonth.getMonth() &&
                  selectedDay.getFullYear() === currentMonth.getFullYear();

                return (
                  <button
                    key={idx}
                    disabled={!isValid}
                    onClick={() =>
                      isValid &&
                      setSelectedDay(
                        new Date(currentMonth.getFullYear(), currentMonth.getMonth(), dayNumber),
                      )
                    }
                    className={`relative aspect-square flex flex-col items-center justify-start pt-1.5 rounded-xl text-sm font-medium transition-all
                      ${!isValid ? "opacity-0 pointer-events-none" : "hover:bg-white/5 cursor-pointer"}
                      ${isToday ? "ring-2 ring-primary text-primary" : "text-foreground"}
                      ${isSelected ? "bg-primary/20 ring-2 ring-primary" : ""}
                    `}
                  >
                    <span>{isValid ? dayNumber : ""}</span>
                    {dayEvents.length > 0 && (
                      <div className="flex gap-0.5 mt-1 flex-wrap justify-center">
                        {dayEvents.slice(0, 3).map((ev) => (
                          <span
                            key={ev.id}
                            className={`w-1.5 h-1.5 rounded-full ${getEventColor(ev.type)}`}
                          />
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-4 mt-6 pt-4 border-t border-border/30">
              {EVENT_TYPES.map((t) => (
                <div
                  key={t.value}
                  className="flex items-center gap-2 text-xs text-muted-foreground"
                >
                  <span className={`w-2.5 h-2.5 rounded-full ${t.color}`} />
                  {t.label}
                </div>
              ))}
            </div>
          </div>

          {/* Sidebar */}
          <div className="flex flex-col gap-6">
            {/* Selected day events */}
            <div className="glass-panel rounded-3xl p-6">
              <h3 className="font-display font-bold text-lg mb-4">
                {selectedDay
                  ? `${selectedDay.getDate()} de ${MONTHS[selectedDay.getMonth()]}`
                  : "Selecione um dia"}
              </h3>
              {selectedDay && selectedDayEvents.length === 0 && (
                <p className="text-muted-foreground text-sm">Nenhuma aula neste dia.</p>
              )}
              <div className="space-y-3">
                {selectedDayEvents.map((ev) => (
                  <EventCard
                    key={ev.id}
                    event={ev}
                    canDelete={role === "teacher" || role === "admin"}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </div>

            {/* Upcoming events */}
            <div className="glass-panel rounded-3xl p-6 flex-1">
              <h3 className="font-display font-bold text-lg mb-4 flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" /> Próximas Aulas
              </h3>
              {upcomingEvents.length === 0 ? (
                <div className="text-center py-8">
                  <CalendarIcon className="w-10 h-10 text-primary/20 mx-auto mb-3" />
                  <p className="text-muted-foreground text-sm">Nenhuma aula agendada.</p>
                  {(role === "teacher" || role === "admin") && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-4 rounded-full"
                      onClick={() => setShowModal(true)}
                    >
                      <Plus className="h-3 w-3 mr-1" /> Agendar aula
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {upcomingEvents.map((ev) => (
                    <EventCard
                      key={ev.id}
                      event={ev}
                      canDelete={role === "teacher" || role === "admin"}
                      onDelete={handleDelete}
                      compact
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Create Event Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="glass-panel rounded-3xl p-8 w-full max-w-lg animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-2xl font-bold">Criar Nova Aula</h2>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full"
                onClick={() => setShowModal(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <form onSubmit={handleCreateEvent} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  Título *
                </label>
                <input
                  className="w-full bg-background/50 border border-border/50 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="Ex: Aula de violão — Iniciantes"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  Tipo de Evento
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {EVENT_TYPES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, type: t.value }))}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm transition-all
                        ${form.type === t.value ? "border-primary bg-primary/10 text-primary" : "border-border/50 hover:bg-white/5"}`}
                    >
                      <t.icon className="h-4 w-4" /> {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                    Início *
                  </label>
                  <input
                    type="datetime-local"
                    className="w-full bg-background/50 border border-border/50 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    value={form.start_time}
                    onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                    Fim *
                  </label>
                  <input
                    type="datetime-local"
                    className="w-full bg-background/50 border border-border/50 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    value={form.end_time}
                    onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  Descrição (opcional)
                </label>
                <textarea
                  className="w-full bg-background/50 border border-border/50 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                  rows={3}
                  placeholder="Detalhes sobre o conteúdo da aula..."
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 rounded-full"
                  onClick={() => setShowModal(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" className="flex-1 rounded-full shadow-glow" disabled={saving}>
                  {saving ? "Salvando..." : "Confirmar Aula"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function EventCard({
  event,
  canDelete,
  onDelete,
  compact = false,
}: {
  event: CalendarEvent;
  canDelete: boolean;
  onDelete: (id: string) => void;
  compact?: boolean;
}) {
  const start = new Date(event.start_time);
  const end = new Date(event.end_time);
  const timeStr = `${start.getHours().toString().padStart(2, "0")}:${start.getMinutes().toString().padStart(2, "0")} – ${end.getHours().toString().padStart(2, "0")}:${end.getMinutes().toString().padStart(2, "0")}`;
  const colorClass = getEventColor(event.type);

  return (
    <div
      className={`group flex items-start gap-3 p-3 rounded-xl border border-border/30 hover:border-primary/30 bg-background/30 transition-all ${compact ? "py-2.5" : ""}`}
    >
      <div
        className={`w-2 rounded-full ${colorClass} shrink-0 mt-1`}
        style={{ minHeight: compact ? 28 : 40 }}
      />
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm truncate">{event.title}</p>
        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
          <Clock className="h-3 w-3" /> {timeStr}
        </p>
        {!compact && (
          <Badge
            variant="outline"
            className="mt-1.5 text-xs border-primary/20 text-primary bg-primary/5"
          >
            {getEventLabel(event.type)}
          </Badge>
        )}
        {!compact && event.description && (
          <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">{event.description}</p>
        )}
      </div>
      {canDelete && (
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 rounded-full opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:bg-destructive/10"
          onClick={() => onDelete(event.id)}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
}
