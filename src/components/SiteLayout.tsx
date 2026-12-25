import { Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Logo, Wordmark } from "@/components/Logo";
import { Menu, X, ArrowRight } from "lucide-react";

export function SiteLayout({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }: any) => setEmail(data.session?.user?.email ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e: any, s: any) =>
      setEmail(s?.user?.email ?? null),
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  async function logout() {
    await supabase.auth.signOut();
    setOpen(false);
    router.navigate({ to: "/" });
  }

  const isAdmin = email?.toLowerCase() === "sparkox19711@gmail.com";
  const nav = [
    { to: "/", label: "Home" },
    { to: "/docs", label: "API Docs" },
    { to: "/keys", label: "API Keys" },
    { to: "/app-password", label: "App Password" },
    { to: "/about", label: "About" },
    ...(isAdmin ? [{ to: "/admin", label: "Admin" }] : []),
  ] as const;

  const linkCls =
    "px-3.5 py-2.5 rounded-full text-sm text-muted-foreground hover:text-foreground hover:bg-white/5 transition inline-flex items-center min-h-[44px]";
  const activeCls =
    "px-3.5 py-2.5 rounded-full text-sm text-primary bg-primary/10 inline-flex items-center min-h-[44px] font-medium";

  return (
    <div className="min-h-screen relative flex flex-col">
      {/* ambient backdrop */}
      <div className="fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <div className="grid-bg absolute inset-0" />
        <div
          className="orb"
          style={{ width: 520, height: 520, top: -260, left: "-8%", background: "oklch(0.82 0.16 165 / 0.13)" }}
        />
        <div
          className="orb"
          style={{ width: 460, height: 460, top: 320, right: "-10%", background: "oklch(0.68 0.17 285 / 0.11)" }}
        />
      </div>

      <header className="sticky top-0 z-50 glass">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[68px] flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 shrink-0 min-h-[44px]" aria-label="fusioniuApi home">
            <Logo size={38} />
            <Wordmark className="text-lg" />
          </Link>

          <nav className="hidden lg:flex items-center gap-0.5" aria-label="Main">
            {nav.map((n) => (
              <Link key={n.to} to={n.to} className={linkCls} activeProps={{ className: activeCls }}>
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2">
            {email ? (
              <>
                <Link to="/dashboard" className={linkCls}>
                  Dashboard
                </Link>
                <button onClick={logout} className={`${linkCls} cursor-pointer`}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className={linkCls}>
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="btn-3d px-5 rounded-full text-sm font-semibold inline-flex items-center gap-1.5"
                >
                  Get started <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>

          <button
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-full border border-border bg-white/5"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {open && (
          <nav className="lg:hidden border-t border-border px-4 py-3 flex flex-col" aria-label="Mobile">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                className="px-3 rounded-xl hover:bg-white/5 inline-flex items-center min-h-[48px] text-[15px]"
                activeProps={{ className: "px-3 rounded-xl bg-primary/10 text-primary inline-flex items-center min-h-[48px] text-[15px] font-medium" }}
              >
                {n.label}
              </Link>
            ))}
            <div className="hairline my-3" />
            {email ? (
              <>
                <Link to="/dashboard" onClick={() => setOpen(false)} className="px-3 rounded-xl hover:bg-white/5 inline-flex items-center min-h-[48px] text-[15px]">
                  Dashboard
                </Link>
                <button onClick={logout} className="text-left px-3 rounded-xl hover:bg-white/5 inline-flex items-center min-h-[48px] text-[15px] text-muted-foreground">
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="px-3 rounded-xl hover:bg-white/5 inline-flex items-center min-h-[48px] text-[15px]">
                  Log in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="btn-3d mt-2 px-5 rounded-full font-semibold inline-flex items-center justify-center gap-1.5 min-h-[48px]"
                >
                  Get started free <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-28 border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <Logo size={34} />
              <Wordmark className="text-base" />
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-sm">
              UPI payments that verify themselves. Create an order, show the QR,
              and the payment is confirmed from your own Gmail — no UTR, no
              screenshot, no payment gateway.
            </p>
            <p className="mt-4 text-xs text-muted-foreground">
              Not a payment gateway. Confirmation is based on the payment email
              in the seller&apos;s inbox and can take 1–2 minutes.
            </p>
          </div>

          <nav aria-label="Product">
            <h4 className="eyebrow mb-4">Product</h4>
            <ul className="space-y-1 text-sm">
              {[
                { to: "/docs", label: "API documentation" },
                { to: "/app-password", label: "Gmail App Password guide" },
                { to: "/keys", label: "API keys" },
                { to: "/register", label: "Create free account" },
                { to: "/about", label: "About the developer" },
              ].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="inline-flex items-center min-h-[40px] text-muted-foreground hover:text-primary transition">
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href="/download/apk" className="inline-flex items-center min-h-[40px] text-muted-foreground hover:text-primary transition">
                  Download Android App
                </a>
              </li>
            </ul>
          </nav>

          <div>
            <h4 className="eyebrow mb-4">Developer</h4>
            <ul className="space-y-1 text-sm">
              <li>
                <a href="https://mespark.in" target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-[40px] text-muted-foreground hover:text-primary transition">
                  Made by <span className="text-primary font-medium ml-1">Spark</span>
                </a>
              </li>
              <li>
                <a href="https://github.com/mespark/fusioniuapi" target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-[40px] text-muted-foreground hover:text-primary transition">
                  GitHub — mespark/fusioniuapi
                </a>
              </li>
              <li>
                <a href="https://instagram.com/mespark.py" target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-[40px] text-muted-foreground hover:text-primary transition">
                  Instagram — @mespark.py
                </a>
              </li>
              <li>
                <a href="https://t.me/btwspark" target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-[40px] text-muted-foreground hover:text-primary transition">
                  Telegram — @btwspark
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>© {new Date().getFullYear()} fusioniuApi · Open source under the MIT licence</span>
            <span>
              Built by{" "}
              <a href="https://mespark.in" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                Spark
              </a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
