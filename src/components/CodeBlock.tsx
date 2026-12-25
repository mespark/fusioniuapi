import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CodeBlock({ code, lang = "bash" }: { code: string; lang?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="code-window rounded-2xl overflow-hidden my-4">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border">
        <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-mono">{lang}</span>
        <button
          onClick={() => {
            navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition min-h-[36px] px-2 -mr-2"
          aria-label="Copy code"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="p-4 sm:p-5 overflow-x-auto text-[12.5px] leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}
