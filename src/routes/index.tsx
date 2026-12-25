import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/SiteLayout";
import { HeroGlobe } from "@/components/HeroGlobe";
import { ArrowRight, Shield, Zap, QrCode, Mail, Lock, Activity, Code2, CheckCircle2 } from "lucide-react";
import logo from "@/assets/fusion-logo.jpeg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "fusioniuApi — Next-Gen FamPay Payment Infrastructure" },
      { name: "description", content: "Integrate FamPay automatic payment verification with lightning-fast APIs. Generate UPI QR codes and verify transactions in real time." },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <SiteLayout>
      {/* HERO */}
      <section className="relative pt-20 pb-32 px-5 overflow-hidden">
        <HeroGlobe />
        <div className="max-w-6xl mx-auto text-center relative">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass mb-8 text-xs font-medium">
            <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
            Auto-verify orders are live
          </div>

          {/* 3D floating logo */}
          <div className="relative inline-block mb-8">
            <div className="absolute inset-0 blur-3xl bg-primary/40 rounded-full" />
            <div className="relative w-28 h-28 md:w-36 md:h-36 mx-auto rounded-3xl overflow-hidden ring-2 ring-primary/50 shadow-[var(--shadow-glow-lg)] float">
              <img src={logo} alt="fusioniuApi" className="w-full h-full object-cover" />
            </div>
          </div>

          <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.05]">
            Next-Generation
            <br />
            <span className="bg-gradient-to-r from-primary via-primary-glow to-accent bg-clip-text text-transparent glow-text">
              Payment Infrastructure
            </span>
          </h1>
          <p className="mt-7 max-w-2xl mx-auto text-lg text-muted-foreground leading-relaxed">
            Create a payment order, show the QR, and get paid confirmed automatically — the buyer sends nothing back, no UTR copying. Built for websites and Telegram bots.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link to="/register" className="btn-3d px-7 py-3.5 rounded-xl font-semibold flex items-center gap-2">
              Get Started Free <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/docs" className="px-7 py-3.5 rounded-xl font-semibold border border-primary/40 hover:bg-primary/10 transition flex items-center gap-2">
              <Code2 className="w-4 h-4" /> View Documentation
            </Link>
          </div>

          <div className="mt-14 flex flex-wrap justify-center gap-3">
            {[
              { label: "Uptime", value: "99.9%", icon: CheckCircle2 },
              { label: "Response", value: "<200ms", icon: Activity },
              { label: "Encrypted", value: "SSL/TLS", icon: Lock },
            ].map((s) => (
              <div key={s.label} className="card-3d rounded-xl px-5 py-3 flex items-center gap-3">
                <s.icon className="w-4 h-4 text-primary" />
                <div className="text-sm">
                  <span className="font-bold text-primary">{s.value}</span>
                  <span className="text-muted-foreground ml-2">{s.label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="px-5 pb-32">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl md:text-5xl font-bold">How It Works</h2>
            <p className="mt-3 text-muted-foreground">Simple 3-step integration — the buyer never sends a UTR or screenshot</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { n: "01", title: "Create Account", desc: "Register with email OTP, set your password, and login to your developer dashboard.", icon: Mail },
              { n: "02", title: "Create Payment Order", desc: "One API call returns a QR for a unique amount (Rs 100.01, Rs 100.02...). The extra paise identify the order, so same-price buyers never mix up.", icon: QrCode },
              { n: "03", title: "Auto-Verified", desc: "As soon as the buyer pays, the confirmation email in your Gmail marks the order paid. Poll the status or receive a signed webhook.", icon: CheckCircle2 },
            ].map((s) => (
              <div key={s.n} className="card-3d rounded-2xl p-7 relative">
                <div className="text-6xl font-bold text-primary/15 absolute top-4 right-5">{s.n}</div>
                <s.icon className="w-10 h-10 text-primary mb-4" />
                <h3 className="text-xl font-semibold mb-2">{s.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="px-5 pb-24">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl md:text-5xl font-bold">Why Choose fusioniuApi</h2>
            <p className="mt-3 text-muted-foreground">Enterprise-grade features built for developers</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { t: "Unique-Amount Orders", d: "Every order gets its own payable amount, expiry and idempotency key. Simultaneous same-price payments stay unambiguous.", i: Shield },
              { t: "Auto-Verification", d: "Payment confirmation via Gmail IMAP scanning, usually within seconds to 1-2 minutes. No manual checks, no UTR from the buyer.", i: Zap },
              { t: "Fraud Prevention", d: "Duplicate UTR detection and amount validation prevent double-spending and replay attacks.", i: Lock },
              { t: "Dynamic UPI QR", d: "Generate dynamic UPI QR codes instantly with merchant name, amount and UPI ID baked in.", i: QrCode },
              { t: "Detailed Analytics", d: "Track all your API calls and statuses from the developer dashboard.", i: Activity },
              { t: "24/7 Developer Support", d: "Direct access via Telegram @btwspark. Report issues, request features anytime.", i: Mail },
            ].map((f) => (
              <div key={f.t} className="card-3d rounded-2xl p-6">
                <div className="w-12 h-12 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center mb-4">
                  <f.i className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-lg mb-1.5">{f.t}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SIGNUP vs NO-SIGNUP */}
      <section className="px-5 pb-32">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl md:text-5xl font-bold">How Access Works</h2>
            <p className="mt-3 text-muted-foreground">Every API call needs a free API key. Sign up once, create a key, start integrating.</p>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="card-3d rounded-2xl p-7">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Before Signup</div>
              <h3 className="text-2xl font-bold mb-4">Read and explore</h3>
              <ul className="space-y-3 text-sm">
                <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-success mt-0.5 shrink-0" /> Install the JavaScript library: npm install fusioniuapi and examples</li>
                <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-success mt-0.5 shrink-0" /> See how auto-verify orders work</li>
                <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-success mt-0.5 shrink-0" /> Install the JavaScript library: npm install fusioniuapi</li>
                <li className="flex gap-2 text-muted-foreground"><span className="w-4 h-4 mt-0.5 shrink-0 text-center">·</span> API calls need a free API key</li>
                <li className="flex gap-2 text-muted-foreground"><span className="w-4 h-4 mt-0.5 shrink-0 text-center">·</span> No request history / logs</li>
                <li className="flex gap-2 text-muted-foreground"><span className="w-4 h-4 mt-0.5 shrink-0 text-center">·</span> No saved settings</li>
              </ul>
            </div>
            <div className="card-3d rounded-2xl p-7 ring-2 ring-primary/40 relative">
              <span className="absolute -top-3 right-5 px-3 py-1 rounded-full text-xs font-semibold btn-3d">Recommended</span>
              <div className="text-xs uppercase tracking-wider text-primary mb-2">With Signup (Free)</div>
              <h3 className="text-2xl font-bold mb-4">Full experience</h3>
              <ul className="space-y-3 text-sm">
                <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-primary mt-0.5 shrink-0" /> API key for orders, QR and verification</li>
                <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-primary mt-0.5 shrink-0" /> Personal dashboard</li>
                <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-primary mt-0.5 shrink-0" /> Full request history & logs</li>
                <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-primary mt-0.5 shrink-0" /> Auto-verify orders with webhooks</li>
                <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-primary mt-0.5 shrink-0" /> Interactive API playground</li>
                <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-primary mt-0.5 shrink-0" /> Priority support from @btwspark</li>
              </ul>
              <Link to="/register" className="mt-6 inline-flex btn-3d px-5 py-2.5 rounded-xl font-semibold">Create free account</Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-20">
        <div className="max-w-4xl mx-auto card-3d rounded-3xl p-10 md:p-14 text-center relative overflow-hidden">
          <div className="orb spin-slow" style={{ width: 300, height: 300, top: -100, left: -100, background: "oklch(0.65 0.24 255 / 0.5)" }} />
          <h2 className="text-3xl md:text-4xl font-bold relative">Ready to integrate?</h2>
          <p className="mt-3 text-muted-foreground relative">Create your free account and start verifying payments in minutes.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3 relative">
            <Link to="/register" className="btn-3d px-7 py-3.5 rounded-xl font-semibold">Create Account</Link>
            <Link to="/docs" className="px-7 py-3.5 rounded-xl font-semibold border border-primary/40 hover:bg-primary/10">Read Docs</Link>
          </div>
        </div>
      </section>
            {/* WHAT IS */}
      <section className="px-5 pb-20">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-2xl font-semibold">What is fusioniuApi?</h2>
          <p className="mt-3 text-muted-foreground">
            fusioniuApi is a developer API for accepting UPI payments without a payment gateway.
            Create an auto-verify order and the buyer pays a unique-amount QR; the payment is
            confirmed from the FamPay email in your Gmail inbox, with no UTR sent by the buyer.
            A JavaScript library (npm install fusioniuapi), signed webhooks and a manual
            UTR check backup are included. Every API call needs a free API key.
          </p>
        </div>
      </section>
    </SiteLayout>
  );
}
