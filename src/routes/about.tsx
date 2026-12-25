import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/SiteLayout";
import { Reveal, spotlightProps } from "@/components/Reveal";
import sparkLogo from "@/assets/spark-logo.png";
import { MapPin, Mail, Code2, Shield, Terminal, Bot, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About the Developer — Spark · fusioniuApi" },
      { name: "description", content: "Meet Spark, the developer behind fusioniuApi. He builds websites, apps, automation, WhatsApp bots and AI tools." },
      { property: "og:title", content: "About Spark — Developer of fusioniuApi" },
      { property: "og:description", content: "Builder of fusioniuApi. Websites, apps, automation, bots and AI tools." },
      { property: "og:url", content: "https://fusioniuapi.mespark.in/about" },
    ],
    links: [{ rel: "canonical", href: "https://fusioniuapi.mespark.in/about" }],
  }),
  component: About,
});

function About() {
  const skills = [
    { icon: Code2, label: "Websites & apps" },
    { icon: Bot, label: "WhatsApp & Telegram bots" },
    { icon: Terminal, label: "Automation & APIs" },
    { icon: Shield, label: "AI tools" },
  ];
  const links = [
    { label: "Portfolio", value: "mespark.in", href: "https://mespark.in" },
    { label: "GitHub", value: "@mespark", href: "https://github.com/mespark" },
    { label: "Instagram", value: "@mespark.py", href: "https://instagram.com/mespark.py" },
    { label: "Telegram", value: "@btwspark", href: "https://t.me/btwspark" },
  ];

  return (
    <SiteLayout>
      <section className="relative overflow-hidden px-4 sm:px-6 py-16 sm:py-20">
        <div className="aurora" aria-hidden="true" />
        <div className="relative max-w-4xl mx-auto">
          <Reveal className="text-center mb-12">
            <div className="relative inline-block mb-6">
              <div className="absolute inset-0 blur-3xl bg-primary/25 rounded-full" aria-hidden="true" />
              <div className="relative w-36 h-36 md:w-44 md:h-44 mx-auto rounded-[2rem] overflow-hidden ring-1 ring-primary/40 shadow-[var(--shadow-glow-lg)]">
                <img src={sparkLogo} alt="Spark" className="w-full h-full object-cover" />
              </div>
            </div>
            <p className="eyebrow">The developer</p>
            <h1 className="mt-3 text-4xl sm:text-6xl font-bold tracking-tight">
              Hey, I&apos;m{" "}
              <a href="https://mespark.in" target="_blank" rel="noopener noreferrer" className="gradient-text hover:underline">
                Spark
              </a>
            </h1>
            <p className="mt-3 text-muted-foreground">Developer of fusioniuApi</p>
          </Reveal>

          <Reveal delay={120}>
            <div className="card-3d spotlight rounded-3xl p-6 sm:p-10" {...spotlightProps()}>
              <h2 className="text-2xl font-bold mb-4">About me</h2>
              <p className="text-muted-foreground leading-relaxed">
                I build websites, apps, automation, WhatsApp bots and AI tools —
                and I learn by shipping real things. fusioniuApi started from a
                simple problem: small sellers and bot developers had no easy way
                to confirm a UPI payment without a payment gateway or manual
                screenshot checking. So I built one, and made it open source.
              </p>
              <p className="text-muted-foreground leading-relaxed mt-4">
                My focus is practical, honest software: clear limits, no fake
                claims, and tools that work on the phone in your pocket — because
                that is where I build from too.
              </p>

              <div className="grid sm:grid-cols-2 gap-3 mt-8">
                <div className="p-4 rounded-2xl border border-border bg-background/40">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                    <MapPin className="w-3.5 h-3.5 text-primary" /> From
                  </div>
                  <div className="font-semibold">Gurgaon, India</div>
                </div>
                <div className="p-4 rounded-2xl border border-border bg-background/40">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                    <Code2 className="w-3.5 h-3.5 text-primary" /> This project
                  </div>
                  <div className="font-semibold">Open source · MIT licence</div>
                </div>
              </div>

              <h3 className="text-lg font-bold mt-10 mb-4">What I work with</h3>
              <div className="flex flex-wrap gap-2">
                {skills.map((s) => (
                  <span key={s.label} className="chip !text-sm !py-2 !px-4">
                    <s.icon className="w-4 h-4 text-primary" /> {s.label}
                  </span>
                ))}
              </div>

              <h3 className="text-lg font-bold mt-10 mb-3">Find me</h3>
              <div className="grid sm:grid-cols-2 gap-3">
                {links.map((l) => (
                  <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-border bg-background/40 hover:border-primary/40 hover:bg-primary/5 transition min-h-[56px]">
                    <span className="text-sm text-muted-foreground">{l.label}</span>
                    <span className="text-sm font-semibold text-primary">{l.value}</span>
                  </a>
                ))}
              </div>

              <div className="mt-10 flex flex-wrap gap-3">
                <a href="mailto:contact@mespark.in" className="btn-3d px-6 rounded-full font-semibold inline-flex items-center gap-2 min-h-[52px]">
                  <Mail className="w-4 h-4" /> contact@mespark.in
                </a>
                <Link to="/docs" className="btn-ghost px-6 rounded-full font-semibold inline-flex items-center gap-2 min-h-[52px]">
                  Read the API docs <ArrowRight className="w-4 h-4 text-primary" />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </SiteLayout>
  );
}
