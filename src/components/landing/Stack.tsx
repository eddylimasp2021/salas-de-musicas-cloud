const items = [
  { value: "99.99%", label: "Uptime SLA" },
  { value: "<50ms", label: "Latência global" },
  { value: "4K HDR", label: "Streaming máximo" },
  { value: "192kHz", label: "Áudio profissional" },
];

export function Stack() {
  return (
    <section id="stack" className="relative py-32 overflow-hidden">
      <div className="absolute inset-0 grid-bg opacity-30" />
      <div className="relative mx-auto max-w-7xl px-4">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <div className="text-sm font-medium text-primary mb-3">PLATAFORMA</div>
            <h2 className="font-display text-4xl md:text-5xl font-bold leading-tight">
              Infraestrutura de <span className="text-gradient">grandes plataformas globais</span>.
            </h2>
            <p className="mt-5 text-muted-foreground text-lg">
              Construído sobre uma stack moderna pronta para escalar de 1 a 1 milhão de alunos. Edge
              functions, CDN global, cache distribuído e segurança de nível bancário.
            </p>
            <div className="mt-10 grid grid-cols-2 gap-6">
              {items.map((s) => (
                <div key={s.label} className="glass rounded-2xl p-5">
                  <div className="font-display text-3xl font-bold text-gradient">{s.value}</div>
                  <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-8 bg-gradient-primary opacity-20 blur-3xl rounded-full" />
            <div className="relative glass rounded-3xl p-8 shadow-elevated">
              <div className="grid grid-cols-3 gap-3 text-xs">
                {[
                  "Next.js",
                  "React",
                  "TypeScript",
                  "WebRTC",
                  "LiveKit",
                  "Postgres",
                  "Redis",
                  "Stripe",
                  "OpenAI",
                  "Cloudflare",
                  "FFmpeg",
                  "ElevenLabs",
                ].map((t) => (
                  <div
                    key={t}
                    className="rounded-xl bg-muted/40 border border-border/50 px-3 py-3 text-center font-mono text-muted-foreground hover:text-foreground hover:border-primary/40 transition"
                  >
                    {t}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
