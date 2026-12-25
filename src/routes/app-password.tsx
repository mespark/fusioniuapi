import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/SiteLayout";
import { Reveal, spotlightProps } from "@/components/Reveal";
import { KeyRound, ShieldCheck, ExternalLink, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/app-password")({
  head: () => ({
    meta: [
      { title: "How to Get a Gmail App Password — fusioniuApi" },
      { name: "description", content: "Step-by-step guide to create a Gmail App Password for fusioniuApi UPI payment verification. Takes about two minutes." },
      { property: "og:title", content: "How to Get a Gmail App Password — fusioniuApi" },
      { property: "og:url", content: "https://fusioniuapi.mespark.in/app-password" },
    ],
    links: [{ rel: "canonical", href: "https://fusioniuapi.mespark.in/app-password" }],
  }),
  component: AppPasswordPage,
});

const STEPS = [
  {
    title: "Enable 2-Step Verification",
    body: "Go to your Google Account → Security → 2-Step Verification, and turn it on. App Passwords are only available when 2-Step Verification is enabled.",
    link: { href: "https://myaccount.google.com/security", label: "Open Google Security" },
  },
  {
    title: "Open the App Passwords page",
    body: "Visit Google's App Passwords page directly. You will be asked to re-enter your Google password.",
    link: { href: "https://myaccount.google.com/apppasswords", label: "Open App Passwords" },
  },
  {
    title: "Create a new App Password",
    body: "In the “App name” field, type something like “fusioniuApi”, then click Create.",
  },
  {
    title: "Copy the 16-character password",
    body: "Google shows a 16-character password in a yellow box. Copy it now — you will not see it again. Spaces do not matter; fusioniuApi strips them automatically.",
  },
  {
    title: "Use it on your server",
    body: "Pass it as the Gmail App Password when creating auto-verify orders from your server, or as the apppass parameter on the legacy /check endpoint. Your normal Gmail password will not work, and the App Password must never appear in browser code.",
  },
];

function AppPasswordPage() {
  return (
    <SiteLayout>
      <section className="relative overflow-hidden px-4 sm:px-6 pt-16 sm:pt-20 pb-12">
        <div className="aurora" aria-hidden="true" />
        <Reveal className="relative max-w-3xl mx-auto text-center">
          <span className="chip"><KeyRound className="w-3.5 h-3.5 text-primary" /> Required for payment verification</span>
          <h1 className="mt-6 text-4xl sm:text-5xl font-bold">
            Gmail <span className="gradient-text">App Password</span> guide
          </h1>
          <p className="mt-5 text-muted-foreground leading-relaxed max-w-2xl mx-auto">
            fusioniuApi reads your Gmail inbox over IMAP to find FamPay payment
            emails. Google requires a special <strong className="text-foreground">App Password</strong> for
            this — your normal password will not work. Setup takes about two minutes.
          </p>
        </Reveal>
      </section>

      <section className="px-4 sm:px-6 pb-20">
        <div className="max-w-3xl mx-auto space-y-4">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} delay={i * 70}>
              <div className="card-3d spotlight rounded-3xl p-6 flex gap-5" {...spotlightProps()}>
                <div className="shrink-0 w-11 h-11 rounded-full btn-3d flex items-center justify-center font-display font-bold !min-h-0">
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="font-bold text-lg">{s.title}</h2>
                  <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{s.body}</p>
                  {s.link && (
                    <a href={s.link.href} target="_blank" rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 text-sm text-primary hover:underline min-h-[44px]">
                      {s.link.label} <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </Reveal>
          ))}

          <Reveal>
            <div className="card-3d rounded-3xl p-6 !border-primary/30">
              <div className="flex items-center gap-2.5 mb-3">
                <ShieldCheck className="w-5 h-5 text-primary" />
                <h2 className="font-bold">Security notes</h2>
              </div>
              <ul className="space-y-2.5 text-sm text-muted-foreground leading-relaxed list-disc ml-5">
                <li>Keep the App Password on your server only — never in browser code, a mobile app, or a public repository.</li>
                <li>Use a dedicated Gmail account that only receives payment emails. If anything goes wrong, revoke the App Password and nothing else is affected.</li>
                <li>With auto-verify orders you can either send credentials per status check (nothing stored), or store them for webhook delivery, in which case the App Password is kept AES-256-GCM encrypted.</li>
                <li>You can revoke an App Password anytime from Google → Security → App Passwords.</li>
              </ul>
            </div>
          </Reveal>

          <div className="text-center pt-4 flex flex-wrap justify-center gap-3">
            <Link to="/docs" className="btn-3d px-6 rounded-full font-semibold inline-flex items-center gap-2 min-h-[52px]">
              Back to API docs <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/register" className="btn-ghost px-6 rounded-full font-semibold inline-flex items-center min-h-[52px]">
              Create free account
            </Link>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
