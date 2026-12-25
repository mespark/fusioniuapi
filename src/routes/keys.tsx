import { createFileRoute, useRouter, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/SiteLayout";
import { Reveal } from "@/components/Reveal";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Key, Plus, Copy, Check, Trash2, Loader2, ShieldAlert, ArrowRight } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/keys")({
  head: () => ({ meta: [{ title: "API Keys — fusioniuApi" }, { name: "robots", content: "noindex" }] }),
  component: KeysPage,
});

type Row = {
  id: string; name: string; key: string; email: string;
  is_active: boolean; request_count: number;
  last_used_at: string | null; ip: string | null; created_at: string;
};

function rndKey() {
  const a = new Uint8Array(24);
  crypto.getRandomValues(a);
  const hex = Array.from(a).map((b) => b.toString(16).padStart(2, "0")).join("");
  return `fk_live_${hex}`;
}

function KeysPage() {
  const router = useRouter();
  const [me, setMe] = useState<{ id: string; email: string } | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  async function reload(uid: string) {
    const { data } = await supabase
      .from("api_keys")
      .select("id,name,key,email,is_active,request_count,last_used_at,ip,created_at")
      .eq("user_id", uid)
      .order("created_at", { ascending: false });
    setRows((data as Row[] | null) ?? []);
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }: any) => {
      if (!data.session) { router.navigate({ to: "/login" }); return; }
      const u = { id: data.session.user.id, email: data.session.user.email as string };
      setMe(u);
      await reload(u.id);
      setReady(true);
    });
  }, [router]);

  async function createKey() {
    if (!me) return;
    if (!name.trim()) { toast.error("Give your key a name"); return; }
    setBusy(true);
    try {
      const ip = await fetch("https://api.ipify.org?format=json").then(r => r.json()).then(d => d.ip).catch(() => null);
      const { error } = await supabase.from("api_keys").insert({
        user_id: me.id, email: me.email, name: name.trim(),
        key: rndKey(), ip, user_agent: navigator.userAgent.slice(0, 200),
      });
      if (error) { toast.error(error.message); return; }
      setName(""); toast.success("Key created");
      await reload(me.id);
    } finally { setBusy(false); }
  }

  async function remove(id: string) {
    if (!confirm("Delete this API key? Existing apps using it will stop working.")) return;
    const { error } = await supabase.from("api_keys").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Deleted");
    if (me) reload(me.id);
  }

  async function toggleActive(r: Row) {
    const { error } = await supabase.from("api_keys").update({ is_active: !r.is_active }).eq("id", r.id);
    if (error) { toast.error(error.message); return; }
    if (me) reload(me.id);
  }

  function copy(k: string) {
    navigator.clipboard.writeText(k);
    setCopied(k); toast.success("Key copied — keep it on your server only");
    setTimeout(() => setCopied(null), 1500);
  }

  if (!ready) {
    return <SiteLayout><div className="min-h-[60vh] flex items-center justify-center text-muted-foreground">Loading your keys…</div></SiteLayout>;
  }

  return (
    <SiteLayout>
      <section className="px-4 sm:px-6 py-12">
        <div className="max-w-5xl mx-auto">
          <Reveal>
            <span className="chip mb-4"><Key className="w-3.5 h-3.5 text-primary" /> API access</span>
            <h1 className="text-3xl sm:text-4xl font-bold">Your API keys</h1>
            <p className="text-muted-foreground mt-2.5 text-sm leading-relaxed max-w-2xl">
              Send your key as <code className="text-primary">Authorization: Bearer YOUR_KEY</code> for
              auto-verify orders, or <code className="text-primary">?key=YOUR_KEY</code> on the legacy
              endpoints. Keys are tied to your account ({me?.email}) and must stay on
              your server — never in browser code.
            </p>
          </Reveal>

          <Reveal delay={80}>
            <div className="card-3d spotlight rounded-3xl p-6 mt-8 mb-4">
              <h2 className="font-bold mb-4 flex items-center gap-2">
                <Plus className="w-4 h-4 text-primary" /> Generate a new key
              </h2>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") createKey(); }}
                  placeholder="Key name (e.g. My Bot, Production, Testing)"
                  aria-label="Key name"
                  className="flex-1 px-4 rounded-xl bg-input border border-border focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none text-sm min-h-[52px] transition"
                />
                <button onClick={createKey} disabled={busy}
                  className="btn-3d px-6 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 min-h-[52px]">
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Generate
                </button>
              </div>
            </div>
          </Reveal>

          <Reveal delay={140}>
            <div className="card-3d rounded-3xl p-6">
              <h2 className="font-bold mb-4">Your keys ({rows.length})</h2>
              {rows.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground text-sm">
                  <ShieldAlert className="w-9 h-9 mx-auto mb-3 opacity-50" />
                  No keys yet. Generate your first key above.
                </div>
              ) : (
                <div className="space-y-3">
                  {rows.map((r) => (
                    <div key={r.id} className="p-4 sm:p-5 rounded-2xl border border-border bg-background/40">
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                        <div className="min-w-0">
                          <div className="font-semibold flex items-center gap-2 flex-wrap">
                            {r.name}
                            {r.is_active
                              ? <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/15 text-primary font-semibold">ACTIVE</span>
                              : <span className="text-[10px] px-2 py-0.5 rounded-full bg-destructive/15 text-destructive font-semibold">DISABLED</span>}
                          </div>
                          <div className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                            Created {new Date(r.created_at).toLocaleString()} · {r.request_count} requests
                            {r.last_used_at && <> · Last used {new Date(r.last_used_at).toLocaleString()}</>}
                            {r.ip && <> · IP {r.ip}</>}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => toggleActive(r)}
                            className="btn-ghost px-4 rounded-full text-xs font-medium min-h-[44px]">
                            {r.is_active ? "Disable" : "Enable"}
                          </button>
                          <button onClick={() => remove(r.id)} aria-label={`Delete key ${r.name}`}
                            className="btn-ghost px-3 rounded-full min-h-[44px] min-w-[44px] inline-flex items-center justify-center hover:!border-destructive/50">
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-3 p-3 rounded-xl bg-background/70 border border-border">
                        <code className="text-[11px] font-mono break-all flex-1 text-primary">{r.key}</code>
                        <button onClick={() => copy(r.key)} aria-label="Copy API key"
                          className="shrink-0 w-11 h-11 rounded-full hover:bg-primary/10 inline-flex items-center justify-center transition">
                          {copied === r.key ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Reveal>

          <p className="mt-6 text-sm text-muted-foreground">
            Next step:{" "}
            <Link to="/docs" className="text-primary font-medium hover:underline inline-flex items-center gap-1.5 min-h-[44px]">
              create your first auto-verify order <ArrowRight className="w-4 h-4" />
            </Link>
          </p>
        </div>
      </section>
    </SiteLayout>
  );
}
