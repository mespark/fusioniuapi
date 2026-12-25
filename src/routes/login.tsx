import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { SiteLayout } from "@/components/SiteLayout";
import { Logo } from "@/components/Logo";
import { Reveal } from "@/components/Reveal";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Mail, Lock, Loader2, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Log in — fusioniuApi" },
      { name: "description", content: "Log in to your fusioniuApi developer dashboard to manage API keys and view request activity." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Login,
});

const inputCls =
  "w-full px-4 rounded-xl bg-input border border-border focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none min-h-[52px] transition";

function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(), password,
    });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Welcome back!");
    router.navigate({ to: "/dashboard" });
  }

  return (
    <SiteLayout>
      <section className="relative overflow-hidden px-4 sm:px-6 py-16 min-h-[78vh] flex items-center">
        <div className="aurora" aria-hidden="true" />
        <Reveal className="relative max-w-md mx-auto w-full">
          <div className="text-center mb-8">
            <Logo size={60} className="mx-auto mb-5" />
            <h1 className="text-4xl font-bold">Welcome <span className="gradient-text">back</span></h1>
            <p className="mt-2.5 text-muted-foreground text-sm">Log in to your developer dashboard.</p>
          </div>
          <div className="card-3d spotlight rounded-3xl p-6 sm:p-8">
            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="text-sm font-medium flex items-center gap-2 mb-2">
                  <Mail className="w-4 h-4 text-primary" /> Email
                </label>
                <input id="login-email" type="email" required autoComplete="email" value={email}
                  onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={inputCls} />
              </div>
              <div>
                <label htmlFor="login-password" className="text-sm font-medium flex items-center gap-2 mb-2">
                  <Lock className="w-4 h-4 text-primary" /> Password
                </label>
                <input id="login-password" type="password" required autoComplete="current-password" value={password}
                  onChange={(e) => setPassword(e.target.value)} placeholder="Your password" className={inputCls} />
              </div>
              <button type="submit" disabled={loading}
                className="w-full btn-3d rounded-full font-semibold flex items-center justify-center gap-2 disabled:opacity-60 min-h-[52px]">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Log in <ArrowRight className="w-4 h-4" /></>}
              </button>
            </form>
          </div>
          <p className="text-center mt-6 text-sm text-muted-foreground">
            New to fusioniuApi?{" "}
            <Link to="/register" className="text-primary font-medium hover:underline inline-flex items-center min-h-[44px]">Create an account</Link>
          </p>
        </Reveal>
      </section>
    </SiteLayout>
  );
}
