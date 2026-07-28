import {
  Mic2,
  Sparkles,
  BookOpen,
  Calendar,
  Users2,
  PenTool,
  CreditCard,
  Award,
  RadioReceiver,
  Activity,
  Rocket,
  Send,
  ShieldAlert,
  Users,
  Building2,
  Wallet,
  Settings,
  Webhook,
  Receipt,
  Footprints,
  Video,
  Music,
} from "lucide-react";

export type Role = "student" | "teacher" | "admin";

export type MenuItem = {
  icon: any;
  title: string;
  desc: string;
  path: string;
  color: string;
  badge?: string | null;
  roles: Role[]; // roles allowed to access
  requiresSchool?: boolean;
};

export const MENU_ITEMS: MenuItem[] = [
  {
    icon: Mic2,
    title: "Studio ao vivo",
    desc: "Aulas em vídeo HD e áudio de baixa latência",
    path: "/studio",
    color: "bg-red-500/10 text-red-400",
    badge: "AO VIVO",
    roles: ["student", "teacher", "admin"],
    requiresSchool: true,
  },
  {
    icon: Sparkles,
    title: "Practice Coach",
    desc: "Rotinas de treino geradas por IA",
    path: "/ai",
    color: "bg-purple-500/10 text-purple-400",
    badge: "PREMIUM",
    roles: ["student", "teacher", "admin"],
    requiresSchool: true,
  },
  {
    icon: BookOpen,
    title: "Cursos Gravados",
    desc: "Vídeo-aulas e materiais",
    path: "/courses",
    color: "bg-blue-500/10 text-blue-400",
    roles: ["student", "teacher", "admin"],
    requiresSchool: true,
  },
  {
    icon: Calendar,
    title: "Agenda",
    desc: "Aulas e chamadas em grupo",
    path: "/calendar",
    color: "bg-cyan-500/10 text-cyan-400",
    roles: ["student", "teacher", "admin"],
    requiresSchool: true,
  },
  {
    icon: Users2,
    title: "Comunidade",
    desc: "Feed, curtidas e comentários",
    path: "/community",
    color: "bg-pink-500/10 text-pink-400",
    roles: ["student", "teacher", "admin"],
    requiresSchool: true,
  },
  {
    icon: PenTool,
    title: "Lousa Virtual",
    desc: "Piano, tabs e desenho livre",
    path: "/whiteboard",
    color: "bg-orange-500/10 text-orange-400",
    roles: ["student", "teacher", "admin"],
  },
  {
    icon: CreditCard,
    title: "Assinaturas",
    desc: "Planos e pagamentos",
    path: "/billing",
    color: "bg-green-500/10 text-green-400",
    roles: ["student", "teacher", "admin"],
    requiresSchool: true,
  },
  {
    icon: Wallet,
    title: "Pagamentos",
    desc: "Aprovados e pendentes em tempo real",
    path: "/payments",
    color: "bg-emerald-500/10 text-emerald-300",
    roles: ["teacher", "admin"],
    requiresSchool: true,
  },
  {
    icon: Settings,
    title: "Config. Stripe",
    desc: "Conectar PIX e cartão da escola",
    path: "/payments-setup",
    color: "bg-fuchsia-500/10 text-fuchsia-300",
    roles: ["teacher", "admin"],
    requiresSchool: true,
  },
  {
    icon: Webhook,
    title: "Logs Webhook",
    desc: "Tentativas e erros do Stripe",
    path: "/webhook-logs",
    color: "bg-indigo-500/10 text-indigo-300",
    roles: ["teacher", "admin"],
    requiresSchool: true,
  },
  {
    icon: Receipt,
    title: "Meus Pagamentos",
    desc: "Recibos e histórico de assinaturas",
    path: "/my-payments",
    color: "bg-sky-500/10 text-sky-300",
    roles: ["student", "teacher", "admin"],
  },
  {
    icon: Award,
    title: "Certificados",
    desc: "Emitir e verificar diplomas",
    path: "/certificates",
    color: "bg-amber-500/10 text-amber-400",
    roles: ["student", "teacher", "admin"],
    requiresSchool: true,
  },
  {
    icon: RadioReceiver,
    title: "Afinador",
    desc: "Detecção de frequência em tempo real",
    path: "/tools/tuner",
    color: "bg-teal-500/10 text-teal-400",
    roles: ["student", "teacher", "admin"],
  },
  {
    icon: Activity,
    title: "Metrônomo",
    desc: "BPM customizado e ritmos variados",
    path: "/tools/metronome",
    color: "bg-indigo-500/10 text-indigo-400",
    roles: ["student", "teacher", "admin"],
  },
  {
    icon: Music,
    title: "Smart Player",
    desc: "Partituras e tablaturas interativas com áudio",
    path: "/tools/smart-player",
    color: "bg-amber-500/10 text-amber-400",
    badge: "PREMIUM",
    roles: ["student", "teacher", "admin"],
  },
  {
    icon: Footprints,
    title: "Treino de Ritmo",
    desc: "Desenvolva seu senso rítmico com exercícios interativos",
    path: "/tools/rhythm-training",
    color: "bg-violet-500/10 text-violet-400",
    badge: "NOVO",
    roles: ["student", "teacher", "admin"],
  },
  {
    icon: Video,
    title: "Video Review",
    desc: "Envie vídeos de prática e receba correções personalizadas",
    path: "/video-feedback",
    color: "bg-indigo-500/10 text-indigo-400",
    badge: "PREMIUM",
    roles: ["student", "teacher", "admin"],
    requiresSchool: true,
  },
  {
    icon: Rocket,
    title: "Lab Experimental",
    desc: "IA, áudio 3D e Jam Session",
    path: "/experimental",
    color: "bg-violet-500/10 text-violet-400",
    badge: "BETA",
    roles: ["student", "teacher", "admin"],
  },
  {
    icon: Send,
    title: "Convites de Alunos",
    desc: "Gerar e compartilhar links de acesso",
    path: "/invites",
    color: "bg-emerald-500/10 text-emerald-400",
    badge: "NOVO",
    roles: ["teacher", "admin"],
    requiresSchool: true,
  },
  {
    icon: Users,
    title: "Minha Área",
    desc: "Perfil e progresso pessoal",
    path: "/student",
    color: "bg-sky-500/10 text-sky-400",
    roles: ["student", "teacher", "admin"],
    requiresSchool: true,
  },
  {
    icon: ShieldAlert,
    title: "Painel Admin",
    desc: "Gestão de usuários e plataforma",
    path: "/admin",
    color: "bg-rose-500/10 text-rose-400",
    roles: ["admin"],
  },
  {
    icon: Building2,
    title: "Minhas Escolas",
    desc: "Trocar ou criar escola",
    path: "/schools",
    color: "bg-slate-500/10 text-slate-300",
    roles: ["student", "teacher", "admin"],
  },
];

MENU_ITEMS.push({
  icon: ShieldAlert,
  title: "Acessos Negados",
  desc: "Auditoria de tentativas bloqueadas",
  path: "/access-logs",
  color: "bg-red-500/10 text-red-400",
  badge: "NOVO",
  roles: ["admin"],
});

export function canAccess(item: MenuItem, role: Role): boolean {
  return item.roles.includes(role);
}

export function visibleMenu(role: Role): MenuItem[] {
  return MENU_ITEMS.filter((i) => canAccess(i, role));
}
