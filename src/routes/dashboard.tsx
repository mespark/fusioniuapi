import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { SiteLayout } from "@/components/SiteLayout";
import { Reveal, spotlightProps } from "@/components/Reveal";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  QrCode, ShieldCheck, BookOpen, MessageCircle, Mail, Activity,
  CheckCircle2, XCircle, TrendingUp, Zap, KeyRound, ArrowRight,
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
  PieChart, Pie, Cell, Legend,
} from "recharts";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — fusioniuApi" }, { name: "robots", content: "noindex" }] }),
  component: Dashboard,
});

type LogRow = { endpoint: string; status: string; created_at: string };

function Dashboard() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [logs, setLogs] = useState<LogRow[]>([]);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }: any) => {
      if (!data.session) {
        router.navigate({ to: "/login" });
        return;
      }
      setEmail(data.session.user.email ?? null);
      const { data: rows } = await supabase
        .from("api_logs")
        .select("endpoint,status,created_at")
        .order("created_at", { ascending: false })
        .limit(200);
      setLogs((rows as LogRow[] | null) ?? []);
      setReady(true);
    });
  }, [router]);

  const stats = useMemo(() => {
    const total = logs.length;
    const success = logs.filter((l) => l.status === "success").length;
    const failed = total - success;
    const rate = total ? Math.round((success / total) * 100) : 0;
    return { total, success, failed, rate };
  }, [logs]);

  const timeline = useMemo(() => {
    const days: { day: string; success: number; failed: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en", { weekday: "short" });
      days.push({ day: label, key, success: 0, failed: 0 } as any);
    }
    logs.forEach((l) => {
      const key = l.created_at.slice(0, 10);
      const slot: any = days.find((d: any) => d.key === key);
      if (!slot) return;
      if (l.status === "success") slot.success++;
      else slot.failed++;
    });
    return days;
  }, [logs]);

  const pieData = useMemo(() => {
    const map = new Map<string, number>();
    logs.forEach((l) => map.set(l.endpoint, (map.get(l.endpoint) ?? 0) + 1));
    return Array.from(map, ([name, value]) => ({ name, value }));
  }, [logs]);

  if (!ready) {
    return (
      <SiteLayout>
        <div className="min-h-[60vh] flex items-center justify-center text-muted-foreground">Loading your dashboard…</div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <section className="px-4 sm:px-6 py-12">
        <div className="max-w-6xl mx-auto">
          <Reveal>
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5 mb-10">
              <div>
                <span className="chip mb-4">
                  <span className="live-dot w-2 h-2 rounded-full bg-primary" /> Account active
                </span>
                <h1 className="text-3xl sm:text-4xl font-bold">
                  Welcome, <span className="gradient-text">{email?.split("@")[0]}</span>
                </h1>
                <p className="text-muted-foreground mt-1.5 text-sm">{email}</p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link to="/keys" className="btn-ghost px-5 rounded-full text-sm font-semibold inline-flex items-center gap-2 min-h-[48px]">
                  <KeyRound className="w-4 h-4 text-primary" /> API keys
                </Link>
                <Link to="/docs" className="btn-3d px-5 rounded-full text-sm font-semibold inline-flex items-center gap-2 min-h-[48px]">
                  <BookOpen className="w-4 h-4" /> Open docs
                </Link>
              </div>
            </div>
          </Reveal>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 mb-5">
            <StatTile icon={Activity} label="Total calls" value={stats.total} accent="text-primary" />
            <StatTile icon={CheckCircle2} label="Successful" value={stats.success} accent="text-primary" />
            <StatTile icon={XCircle} label="Failed" value={stats.failed} accent="text-destructive" />
            <StatTile icon={TrendingUp} label="Success rate" value={`${stats.rate}%`} accent="text-accent" />
          </div>

          <div className="grid lg:grid-cols-3 gap-4 mb-5">
            <div className="lg:col-span-2 card-3d rounded-3xl p-5 sm:p-6">
              <h3 className="font-bold">API activity — last 7 days</h3>
              <p className="text-xs text-muted-foreground mb-4 mt-1">Successful vs failed requests</p>
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={timeline} margin={{ left: -20, right: 10, top: 10 }}>
                  <defs>
                    <linearGradient id="gSuccess" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3ef0b8" stopOpacity={0.55} />
                      <stop offset="100%" stopColor="#3ef0b8" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gFail" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f87171" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#f87171" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="day" stroke="#8fa39c" fontSize={11} />
                  <YAxis stroke="#8fa39c" fontSize={11} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: "#0d1514", border: "1px solid rgba(62,240,184,0.3)", borderRadius: 12, fontSize: 12 }} />
                  <Area type="monotone" dataKey="success" stroke="#3ef0b8" strokeWidth={2} fill="url(#gSuccess)" />
                  <Area type="monotone" dataKey="failed" stroke="#f87171" strokeWidth={2} fill="url(#gFail)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="card-3d rounded-3xl p-5 sm:p-6">
              <h3 className="font-bold">Endpoint usage</h3>
              <p className="text-xs text-muted-foreground mb-4 mt-1">Distribution by endpoint</p>
              {pieData.length === 0 ? (
                <div className="h-[260px] flex flex-col items-center justify-center gap-3 text-sm text-muted-foreground text-center px-4">
                  No API calls yet.
                  <Link to="/docs" className="text-primary font-medium inline-flex items-center gap-1.5 min-h-[44px]">
                    Make your first call <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={4}>
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={["#3ef0b8", "#8b7cff", "#2dd4c4", "#fbbf24"][i % 4]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: "#0d1514", border: "1px solid rgba(62,240,184,0.3)", borderRadius: 12, fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <EndpointCard
              icon={Zap}
              title="Auto-verify orders"
              desc="Recommended. Create an order, show the unique-amount QR, and the payment confirms itself. API key required."
              code="POST /api/public/orders"
            />
            <EndpointCard
              icon={QrCode}
              title="Generate UPI QR"
              desc="Legacy fixed-amount QR with your UPI ID, amount and merchant name. API key required."
              code="GET /api/public/genqr?key=...&upi=...&amount=10&name=Store"
            />
            <EndpointCard
              icon={ShieldCheck}
              title="Verify by UTR"
              desc="Legacy manual backup check against your Gmail. Needs a Gmail App Password and your API key."
              code="GET /api/public/check?key=...&mail=...&utr=...&amount=..."
              footer={
                <Link to="/app-password" className="mt-3 inline-flex items-center gap-1.5 text-sm text-primary hover:underline min-h-[44px]">
                  How to get an App Password <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              }
            />
          </div>

          <div className="mt-5 card-3d rounded-3xl p-6">
            <h3 className="font-bold mb-4">Need help?</h3>
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <a href="https://t.me/btwspark" target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 rounded-2xl border border-border hover:border-primary/40 hover:bg-primary/5 transition min-h-[56px]">
                <MessageCircle className="w-5 h-5 text-primary" />
                <span>Telegram: <strong>@btwspark</strong></span>
              </a>
              <a href="mailto:contact@mespark.in"
                className="flex items-center gap-3 p-4 rounded-2xl border border-border hover:border-primary/40 hover:bg-primary/5 transition min-h-[56px]">
                <Mail className="w-5 h-5 text-primary" />
                <span>contact@mespark.in</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}

function EndpointCard({ icon: Icon, title, desc, code, footer }: {
  icon: any; title: string; desc: string; code: string; footer?: React.ReactNode;
}) {
  return (
    <div className="card-3d spotlight rounded-3xl p-6" {...spotlightProps()}>
      <span className="w-11 h-11 rounded-2xl bg-primary/10 border border-primary/30 flex items-center justify-center mb-4">
        <Icon className="w-5 h-5 text-primary" />
      </span>
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">{desc}</p>
      <pre className="mt-4 p-3.5 rounded-xl bg-background/60 border border-border text-[11px] font-mono overflow-x-auto"><code>{code}</code></pre>
      {footer}
    </div>
  );
}

function StatTile({ icon: Icon, label, value, accent }: { icon: any; label: string; value: string | number; accent: string }) {
  return (
    <div className="card-3d spotlight rounded-3xl p-5" {...spotlightProps()}>
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-xs text-muted-foreground">{label}</span>
        <Icon className={`w-4 h-4 ${accent}`} />
      </div>
      <div className={`text-3xl font-display font-bold ${accent}`}>{value}</div>
    </div>
  );
}
