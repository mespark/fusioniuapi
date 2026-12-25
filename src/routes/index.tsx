import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/SiteLayout";
import { Reveal, spotlightProps } from "@/components/Reveal";
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight, ShieldCheck, QrCode, MailCheck, Lock, Code2, CheckCircle2,
  XCircle, Bot, Globe, Timer, Fingerprint, Webhook, ChevronDown,
  IndianRupee, ScanLine, BellRing, Smartphone, Download,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "fusioniuApi — UPI Payments That Verify Themselves" },
      { name: "description", content: "Accept UPI payments without a payment gateway. Create an auto-verify order, show a unique-amount QR, and the payment confirms itself from your Gmail. No UTR, no screenshot. Free API key, open source." },
      { property: "og:title", content: "fusioniuApi — UPI Payments That Verify Themselves" },
      { property: "og:url", content: "https://fusioniuapi.mespark.in/" },
    ],
    links: [{ rel: "canonical", href: "https://fusioniuapi.mespark.in/" }],
  }),
  component: Index,
});

const DEMO_STEPS = [
  { icon: Code2, title: "Your server creates an order", detail: "POST /api/public/orders · amount ₹100" },
  { icon: QrCode, title: "Buyer sees a unique-amount QR", detail: "Pay exactly ₹100.01 — the paise name the order" },
  { icon: IndianRupee, title: "Buyer pays and closes the app", detail: "Nothing to send back. No UTR, no screenshot." },
  { icon: MailCheck, title: "Payment email is matched", detail: "FamPay “You received ₹100.01” found in your Gmail" },
  { icon: CheckCircle2, title: "Order marked paid", detail: "Poll the status, or get a signed webhook" },
];

const QR_PATTERN = [
  1,1,1,0,1,1,1, 1,0,1,0,0,1,0, 1,1,1,0,1,0,1, 0,0,0,1,0,1,0,
  1,0,1,0,1,1,1, 0,1,0,1,0,0,1, 1,1,1,0,1,0,1,
];

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function OrderDemo() {
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    if (reducedMotion()) { setStep(DEMO_STEPS.length - 1); return; }
    const id = setInterval(() => setStep((s) => (s + 1) % (DEMO_STEPS.length + 1)), 1900);
    return () => clearInterval(id);
  }, [paused]);
  const paid = step >= DEMO_STEPS.length - 1;
  return (
    <div className="card-3d spotlight rounded-3xl p-5 sm:p-7 text-left" {...spotlightProps()}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
          <span className="w-2.5 h-2.5 rounded-full bg-destructive/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-primary/80" />
          <span className="ml-2 hidden sm:inline">order · cart-42</span>
        </div>
        <span className={`chip !py-1 text-[11px] font-mono ${paid ? "!text-primary !border-primary/40" : ""}`} aria-live="polite">
          <span className={`w-1.5 h-1.5 rounded-full ${paid ? "bg-primary" : "bg-amber-400 animate-pulse"}`} />
          {paid ? "status: paid" : "status: pending"}
        </span>
      </div>
      <div className="grid sm:grid-cols-[150px_1fr] gap-5 items-start">
        <div className="relative mx-auto w-[150px] shrink-0">
          <div className="relative rounded-2xl bg-white p-3 overflow-hidden">
            <div className="grid grid-cols-7 gap-[3px]" aria-hidden="true">
              {QR_PATTERN.map((on, i) => (
                <span key={i} className={`aspect-square rounded-[2px] ${on ? "bg-neutral-900" : "bg-white"}`} />
              ))}
            </div>
            {!paid && <span className="scan-line" aria-hidden="true" />}
            {paid && (
              <span className="pop-in absolute inset-0 flex items-center justify-center bg-white/85">
                <CheckCircle2 className="w-14 h-14 text-emerald-500" />
              </span>
            )}
          </div>
          <p className="mt-3 text-center text-sm">
            <span className="text-muted-foreground">Pay exactly</span>{" "}
            <strong className="font-display text-lg text-primary">₹100.01</strong>
          </p>
          <p className="text-center text-[11px] text-muted-foreground font-mono">expires in 10:00</p>
        </div>
        <ol className="space-y-2">
          {DEMO_STEPS.map((s, i) => (
            <li key={s.title} className={`demo-step flex gap-3 rounded-xl border border-border px-3.5 py-3 ${i === step ? "is-active" : i < step ? "is-done" : ""}`}>
              <s.icon className={`w-5 h-5 shrink-0 mt-0.5 ${i <= step ? "text-primary" : "text-muted-foreground"}`} />
              <span>
                <span className="block text-sm font-medium leading-snug">{s.title}</span>
                <span className="block text-xs text-muted-foreground mt-0.5 leading-relaxed">{s.detail}</span>
              </span>
              {i < step && <CheckCircle2 className="w-4 h-4 text-primary ml-auto shrink-0 mt-1" />}
            </li>
          ))}
        </ol>
      </div>
      <p className="mt-5 text-[11px] text-muted-foreground text-center">
        Illustration of the flow. Confirmation follows the payment email and can take 1–2 minutes.
      </p>
    </div>
  );
}

const CODE_LINES: ReactNode[] = [
  <><span className="tok-k">const</span> <span className="tok-p">order</span> = <span className="tok-k">await</span> payments.<span className="tok-f">createOrder</span>({"{"}</>,
  <>{"  "}amount: <span className="tok-n">100</span>,</>,
  <>{"  "}upiId: <span className="tok-s">"yourname@fam"</span>,</>,
  <>{"  "}payeeName: <span className="tok-s">"My Store"</span>,</>,
  <>{"}"});</>,
  <span className="tok-c">{"// Show order.qr_image — buyer pays ₹100.01 exactly"}</span>,
  <><span className="tok-k">const</span> <span className="tok-p">final</span> = <span className="tok-k">await</span> payments.<span className="tok-f">waitForPayment</span>(order.id);</>,
  <><span className="tok-k">if</span> (final.status === <span className="tok-s">"paid"</span>) deliverProduct();</>,
];

function CodeWindow() {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (reducedMotion()) { setShown(CODE_LINES.length); return; }
    let n = 0;
    const id = setInterval(() => {
      n += 1;
      setShown(n);
      if (n >= CODE_LINES.length) clearInterval(id);
    }, 340);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="code-window rounded-2xl overflow-hidden text-left">
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border">
        <span className="text-xs font-mono text-muted-foreground">checkout.js — your server</span>
        <span className="chip !py-0.5 !px-2.5 text-[10px] font-mono">npm install fusioniuapi</span>
      </div>
      <pre className="p-4 sm:p-5 text-[12.5px] sm:text-[13px] leading-6 overflow-x-auto">
        <code>
          {CODE_LINES.map((line, i) => (
            <span key={i} className={`code-line block whitespace-pre ${i < shown ? "is-in" : ""}`}>
              <span className="text-muted-foreground/50 select-none mr-3">{String(i + 1).padStart(2, "0")}</span>
              {line}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

const USE_CASES = [
  "Telegram bots", "WhatsApp bots", "Small online stores", "Digital products",
  "Course & ebook sales", "Game top-ups", "SaaS side projects", "Freelance tools",
];

const FAQS = [
  { q: "Is this a payment gateway?", a: "No. Money goes straight from the buyer to your own UPI ID. fusioniuApi only verifies that the payment arrived, by matching the FamPay confirmation email in your Gmail. There is no gateway account, no KYC with us, and no commission taken by the API." },
  { q: "Why does the buyer pay ₹100.01 instead of ₹100?", a: "The extra paise are the order's fingerprint. If two buyers pay the same price at the same time, ₹100.01 and ₹100.02 tell the API exactly which order each payment belongs to. The buyer must pay the exact amount shown in the QR and not round it." },
  { q: "How fast is confirmation?", a: "As fast as the payment email arrives — usually seconds, sometimes 1–2 minutes. Show a “checking your payment” state in your app while the order is pending. This is email-based verification, not instant bank confirmation." },
  { q: "What if the buyer pays the rounded amount or pays late?", a: "A rounded payment is not auto-verified; settle it manually with the legacy /check endpoint using the buyer's UTR. A payment after the QR expires is reported as expired with late_payment_detected and is never silently accepted, so you can refund or deliver by hand." },
  { q: "Is my Gmail password safe?", a: "You use a Gmail App Password, never your real password, and it should stay on your server only. If you store it for webhook delivery it is kept AES-256-GCM encrypted. Best practice: use a dedicated Gmail inbox that only receives payment emails, so you can revoke access anytime." },
  { q: "What does it cost?", a: "The API key is free and the project is open source under the MIT licence, so you can also self-host it. The JavaScript library is on npm: npm install fusioniuapi (npmjs.com/package/fusioniuapi)." },
];

const FEATURES = [
  { icon: Fingerprint, title: "Unique-amount orders", wide: true, desc: "Every order gets its own payable amount, expiry and idempotency key. Two buyers paying the same price in the same second still get different amounts, enforced by a database constraint — not by hope." },
  { icon: Webhook, title: "Signed webhooks", wide: false, desc: "HMAC-signed order.paid events with automatic retries and backoff. Prefer polling? That works too." },
  { icon: ShieldCheck, title: "One payment, one order", wide: false, desc: "A confirmation email or UTR can verify exactly once, across both auto-verify and the manual check. Replays are rejected." },
  { icon: Timer, title: "Honest expiry", wide: false, desc: "QRs expire in 10 minutes by default. Late payments are flagged with late_payment_detected, never silently accepted." },
  { icon: Bot, title: "Bots & websites", wide: false, desc: "Plain REST + JSON, a JavaScript library on npm (npm install fusioniuapi) and copy-paste examples for Telegram bots and web servers." },
];

function Index() {
  return (
    <SiteLayout>
      <section className="relative overflow-hidden px-4 sm:px-6 pt-16 sm:pt-24 pb-16">
        <div className="aurora" aria-hidden="true" />
        <div className="relative max-w-6xl mx-auto text-center">
          <Reveal>
            <span className="chip">
              <span className="live-dot w-2 h-2 rounded-full bg-primary" />
              Auto-verify orders are live · Free API key
            </span>
          </Reveal>
          <Reveal delay={90}>
            <h1 className="mt-7 text-[42px] leading-[1.04] sm:text-6xl lg:text-7xl font-bold">
              UPI payments that<br />
              <span className="gradient-text">verify themselves.</span>
            </h1>
          </Reveal>
          <Reveal delay={180}>
            <p className="mt-6 max-w-2xl mx-auto text-base sm:text-lg text-muted-foreground leading-relaxed">
              Create an order, show the QR, and the payment is confirmed automatically
              from your own Gmail. The buyer sends nothing back — no UTR to copy, no
              screenshot to check, no payment gateway to sign up for.
            </p>
          </Reveal>
          <Reveal delay={260}>
            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link to="/register" className="btn-3d w-full sm:w-auto px-7 rounded-full font-semibold inline-flex items-center justify-center gap-2 min-h-[52px]">
                Get your free API key <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/docs" className="btn-ghost w-full sm:w-auto px-7 rounded-full font-semibold inline-flex items-center justify-center gap-2 min-h-[52px]">
                <Code2 className="w-4 h-4 text-primary" /> Read the documentation
              </Link>
            </div>
            <div className="mt-7 flex flex-wrap justify-center gap-2">
              {["No gateway account", "No commission", "Open source · MIT", "Built for bots & websites"].map((t) => (
                <span key={t} className="chip"><CheckCircle2 className="w-3.5 h-3.5 text-primary" /> {t}</span>
              ))}
            </div>
          </Reveal>
          <Reveal delay={340} className="mt-14 max-w-4xl mx-auto">
            <OrderDemo />
          </Reveal>
        </div>
      </section>

      <section className="py-4" aria-label="Use cases">
        <p className="eyebrow text-center mb-5">Made for</p>
        <div className="marquee">
          <div className="marquee-track font-display text-lg sm:text-xl font-semibold text-muted-foreground">
            {[...USE_CASES, ...USE_CASES].map((u, i) => (
              <span key={i} className="flex items-center gap-11 whitespace-nowrap">
                {u} <span className="w-1.5 h-1.5 rounded-full bg-primary/70 inline-block" />
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 py-20 sm:py-28">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <Reveal>
            <p className="eyebrow">How it works</p>
            <h2 className="mt-3 text-3xl sm:text-5xl font-bold leading-tight">
              One API call.<br /><span className="gradient-text">Zero buyer effort.</span>
            </h2>
            <ol className="mt-8 space-y-5">
              {[
                ["Create a free account", "Sign up with email, create an API key from your dashboard. Every API call needs a key."],
                ["Create an order from your server", "Send your price, UPI ID and shop name. You get back a QR for a unique amount, an expiry time and an order ID."],
                ["Buyer pays the exact amount", "They scan, pay ₹100.01, and they are done. The paise identify the order, so same-price buyers never mix up."],
                ["You get told it is paid", "Poll the order status every few seconds, or receive a signed webhook. Then deliver the product."],
              ].map(([title, desc], i) => (
                <li key={title} className="flex gap-4">
                  <span className="shrink-0 w-9 h-9 rounded-full btn-3d flex items-center justify-center font-display font-bold text-sm !min-h-0">{i + 1}</span>
                  <span>
                    <strong className="block font-display">{title}</strong>
                    <span className="block text-sm text-muted-foreground mt-1 leading-relaxed">{desc}</span>
                  </span>
                </li>
              ))}
            </ol>
            <Link to="/docs" className="mt-8 inline-flex items-center gap-2 text-primary font-medium min-h-[44px] hover:gap-3 transition-all">
              See the full API reference <ArrowRight className="w-4 h-4" />
            </Link>
          </Reveal>
          <Reveal delay={140}>
            <CodeWindow />
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              {[["10 min", "QR expiry"], ["₹0.01", "order fingerprint"], ["1 payment", "= 1 order, ever"]].map(([v, l]) => (
                <div key={l} className="card-3d rounded-2xl px-2 py-4">
                  <div className="font-display font-bold text-primary">{v}</div>
                  <div className="text-[11px] text-muted-foreground mt-1">{l}</div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="px-4 sm:px-6 py-10 sm:py-16">
        <div className="max-w-6xl mx-auto">
          <Reveal className="text-center max-w-2xl mx-auto">
            <p className="eyebrow">Why developers use it</p>
            <h2 className="mt-3 text-3xl sm:text-5xl font-bold">Small API. <span className="gradient-text">Serious details.</span></h2>
            <p className="mt-4 text-muted-foreground">
              The hard parts of email-based verification — duplicates, races, retries,
              late payments — are handled in the database, not left to your code.
            </p>
          </Reveal>
          <div className="mt-12 grid md:grid-cols-3 gap-4">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={(i % 3) * 100} className={f.wide ? "md:col-span-2" : ""}>
                <article className="card-3d spotlight rounded-3xl p-7 h-full" {...spotlightProps()}>
                  <f.icon className="w-9 h-9 text-primary mb-4" />
                  <h3 className="text-xl font-bold">{f.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
                  {f.wide && (
                    <div className="mt-5 flex flex-wrap gap-2 font-mono text-xs">
                      {["₹100.01", "₹100.02", "₹100.03"].map((a) => (
                        <span key={a} className="chip !text-primary">{a} → one order</span>
                      ))}
                    </div>
                  )}
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 py-20">
        <div className="max-w-6xl mx-auto">
          <Reveal className="text-center">
            <p className="eyebrow">The difference</p>
            <h2 className="mt-3 text-3xl sm:text-5xl font-bold">Stop checking screenshots.</h2>
          </Reveal>
          <div className="mt-12 grid md:grid-cols-2 gap-4">
            <Reveal>
              <div className="card-3d rounded-3xl p-7 h-full">
                <h3 className="font-display font-bold text-lg text-muted-foreground">The manual way</h3>
                <ul className="mt-5 space-y-3.5 text-sm">
                  {[
                    "Buyer pays, then hunts for the UTR in their app",
                    "They paste it wrong, or send a fake screenshot",
                    "You open Gmail and search by hand, every time",
                    "Two same-price buyers? Pure guesswork",
                    "Delivery waits until you are awake and free",
                  ].map((t) => (
                    <li key={t} className="flex gap-2.5 text-muted-foreground">
                      <XCircle className="w-5 h-5 shrink-0 text-destructive/80" /> {t}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <div className="card-3d spotlight rounded-3xl p-7 h-full !border-primary/35" {...spotlightProps()}>
                <h3 className="font-display font-bold text-lg">With <span className="gradient-text">fusioniuApi</span></h3>
                <ul className="mt-5 space-y-3.5 text-sm">
                  {[
                    "Buyer scans the QR, pays the exact amount, done",
                    "The unique paise identify the order automatically",
                    "The payment email is matched for you in the background",
                    "Same-price orders can never be mixed up",
                    "Your bot or site delivers the moment it is paid",
                  ].map((t) => (
                    <li key={t} className="flex gap-2.5">
                      <CheckCircle2 className="w-5 h-5 shrink-0 text-primary" /> {t}
                    </li>
                  ))}
                </ul>
                <Link to="/register" className="btn-3d mt-7 px-6 rounded-full font-semibold inline-flex items-center gap-2">
                  Start free <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 pb-20">
        <Reveal className="max-w-6xl mx-auto">
          <div className="card-3d rounded-3xl p-7 sm:p-10 grid md:grid-cols-[auto_1fr] gap-6">
            <span className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/30 flex items-center justify-center">
              <Lock className="w-6 h-6 text-primary" />
            </span>
            <div>
              <h2 className="text-2xl font-bold">Honest limits, stated plainly</h2>
              <div className="mt-4 grid sm:grid-cols-2 gap-x-8 gap-y-3 text-sm text-muted-foreground leading-relaxed">
                <p><strong className="text-foreground">Not a payment gateway.</strong> Verification trusts the confirmation email in your Gmail — good for small sellers and bots, not a replacement for a bank or gateway where large money is at stake.</p>
                <p><strong className="text-foreground">Email takes time.</strong> Confirmation usually lands in seconds, but can take 1–2 minutes. Design your checkout to wait gracefully.</p>
                <p><strong className="text-foreground">Exact amount matters.</strong> If the buyer rounds ₹100.01 to ₹100, auto-verify cannot match it — settle manually with their UTR via the backup endpoint.</p>
                <p><strong className="text-foreground">Keep secrets on your server.</strong> Your API key and Gmail App Password must never appear in browser code or a public repo. Use a dedicated inbox.</p>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="px-4 sm:px-6 pb-24">
        <div className="max-w-3xl mx-auto">
          <Reveal className="text-center">
            <p className="eyebrow">Questions</p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold">Before you integrate</h2>
          </Reveal>
          <div className="mt-10 space-y-3">
            {FAQS.map((f, i) => (
              <Reveal key={f.q} delay={i * 60}>
                <details className="faq card-3d rounded-2xl">
                  <summary className="flex items-center justify-between gap-4 px-6 py-4 font-display font-semibold">
                    {f.q}
                    <ChevronDown className="faq-chevron w-5 h-5 text-primary shrink-0" />
                  </summary>
                  <p className="px-6 pb-6 text-sm text-muted-foreground leading-relaxed">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 pb-20">
        <Reveal className="max-w-6xl mx-auto">
          <div className="card-3d rounded-3xl p-7 sm:p-10 grid md:grid-cols-[auto_1fr_auto] items-center gap-6">
            <span className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/30 flex items-center justify-center">
              <Smartphone className="w-6 h-6 text-primary" />
            </span>
            <div>
              <h2 className="text-2xl font-bold">Get the Android app</h2>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed max-w-xl">
                The fusioniuApi Android app puts your dashboard, API keys and docs
                one tap away. It loads this live website, so every update appears
                in the app automatically. First launch needs internet, and Android
                may show an &ldquo;unknown app&rdquo; warning during install — that is
                normal for apps downloaded outside the Play Store.
              </p>
            </div>
            <a href="/download/apk" className="btn-3d px-7 rounded-full font-semibold inline-flex items-center justify-center gap-2 min-h-[52px] w-full md:w-auto">
              <Download className="w-4 h-4" /> Download Android App
            </a>
          </div>
        </Reveal>
      </section>

      <section className="px-4 sm:px-6 pb-8">
        <Reveal className="max-w-5xl mx-auto">
          <div className="relative overflow-hidden card-3d spotlight rounded-[2rem] px-6 py-14 sm:p-16 text-center" {...spotlightProps()}>
            <div className="aurora" aria-hidden="true" />
            <div className="relative">
              <ScanLine className="w-10 h-10 text-primary mx-auto mb-5" />
              <h2 className="text-3xl sm:text-5xl font-bold leading-tight">
                Your next payment could<br /><span className="gradient-text">confirm itself.</span>
              </h2>
              <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
                Create a free account, generate an API key, and make your first
                auto-verify order in minutes.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
                <Link to="/register" className="btn-3d px-7 rounded-full font-semibold inline-flex items-center justify-center gap-2 min-h-[52px]">
                  Create free account <ArrowRight className="w-4 h-4" />
                </Link>
                <a href="https://github.com/mespark/fusioniuapi" target="_blank" rel="noopener noreferrer"
                  className="btn-ghost px-7 rounded-full font-semibold inline-flex items-center justify-center gap-2 min-h-[52px]">
                  <Globe className="w-4 h-4 text-primary" /> View on GitHub
                </a>
              </div>
              <p className="mt-6 text-xs text-muted-foreground flex items-center justify-center gap-1.5">
                <BellRing className="w-3.5 h-3.5" /> Questions? Telegram{" "}
                <a href="https://t.me/btwspark" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">@btwspark</a>
              </p>
            </div>
          </div>
        </Reveal>
        <div className="max-w-3xl mx-auto mt-16 text-center">
          <h2 className="text-xl font-bold">What is fusioniuApi?</h2>
          <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
            fusioniuApi is a free, open-source developer API for accepting UPI payments
            without a payment gateway. Create an auto-verify order and the buyer pays a
            unique-amount QR code; the payment is then confirmed automatically from the
            FamPay email in the seller&apos;s Gmail inbox, with no UTR or screenshot sent
            by the buyer. It includes signed webhooks, a manual UTR check as backup, and
            a JavaScript library on npm (npm install fusioniuapi). Every API call needs a free
            API key. Made by{" "}
            <a href="https://mespark.in" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Spark</a>.
          </p>
        </div>
      </section>
    </SiteLayout>
  );
}
