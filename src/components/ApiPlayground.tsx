import { useState } from "react";
import { Play, Loader2, Copy, Check, FlaskConical } from "lucide-react";
import { toast } from "sonner";

type Endpoint = "genqr" | "check";

export function ApiPlayground() {
  const [endpoint, setEndpoint] = useState<Endpoint>("genqr");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<string>("");
  const [status, setStatus] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const [apiKey, setApiKey] = useState("");
  const [upi, setUpi] = useState("yourname@fam");
  const [amount, setAmount] = useState("10");
  const [name, setName] = useState("My Store");
  const [mail, setMail] = useState("");
  const [apppass, setApppass] = useState("");
  const [utr, setUtr] = useState("");
  const [txnid, setTxnid] = useState("");
  const [checkAmount, setCheckAmount] = useState("10");

  const buildUrl = (mask = false) => {
    const base = typeof window !== "undefined" ? window.location.origin : "";
    const secret = (v: string) => (mask && v ? "••••••••" : v);
    if (endpoint === "genqr") {
      const p = new URLSearchParams({ key: secret(apiKey), upi, amount, name });
      return `${base}/api/public/genqr?${p}`;
    }
    const p = new URLSearchParams({ key: secret(apiKey), mail, apppass: secret(apppass), amount: checkAmount });
    if (utr) p.set("utr", utr);
    if (txnid) p.set("txnid", txnid);
    return `${base}/api/public/check?${p}`;
  };

  const runRequest = async () => {
    setLoading(true);
    setResponse("");
    setStatus(null);
    try {
      const res = await fetch(buildUrl());
      setStatus(res.status);
      const text = await res.text();
      try {
        setResponse(JSON.stringify(JSON.parse(text), null, 2));
      } catch {
        setResponse(text);
      }
    } catch (e: any) {
      setResponse(`Network error: ${e?.message ?? String(e)}`);
    } finally {
      setLoading(false);
    }
  };

  const copyUrl = async () => {
    await navigator.clipboard.writeText(buildUrl());
    setCopied(true);
    toast.success("URL copied — it contains your key, keep it private");
    setTimeout(() => setCopied(false), 1500);
  };

  const parsedQr = (() => {
    try {
      const o = JSON.parse(response);
      return o?.data?.qr_image as string | undefined;
    } catch {
      return undefined;
    }
  })();

  return (
    <div className="card-3d rounded-3xl p-5 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h3 className="text-xl font-bold flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-primary" /> Live API playground
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Try the legacy endpoints from your browser. Paste your API key —
            it is only sent to this site&apos;s API.
          </p>
        </div>
        <div className="flex bg-input rounded-full p-1 border border-border" role="tablist" aria-label="Endpoint">
          {(["genqr", "check"] as Endpoint[]).map((e) => (
            <button
              key={e}
              role="tab"
              aria-selected={endpoint === e}
              onClick={() => { setEndpoint(e); setResponse(""); setStatus(null); }}
              className={`px-5 rounded-full text-sm font-semibold transition min-h-[40px] ${
                endpoint === e ? "btn-3d !min-h-[40px]" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              /{e}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-3.5">
          <Field label="API key" value={apiKey} onChange={setApiKey} placeholder="fk_live_..." type="password" />
          {endpoint === "genqr" ? (
            <>
              <Field label="UPI ID" value={upi} onChange={setUpi} placeholder="yourname@fam" />
              <Field label="Amount (₹)" value={amount} onChange={setAmount} placeholder="10" inputMode="decimal" />
              <Field label="Merchant name" value={name} onChange={setName} placeholder="My Store" />
            </>
          ) : (
            <>
              <Field label="Gmail" value={mail} onChange={setMail} placeholder="you@gmail.com" type="email" />
              <Field label="Gmail App Password" value={apppass} onChange={setApppass} placeholder="16-character app password" type="password" />
              <div className="grid grid-cols-2 gap-3">
                <Field label="UTR" value={utr} onChange={setUtr} placeholder="301268197755" inputMode="numeric" />
                <Field label="or Txn ID" value={txnid} onChange={setTxnid} placeholder="FMPIB..." />
              </div>
              <Field label="Amount (₹)" value={checkAmount} onChange={setCheckAmount} placeholder="10" inputMode="decimal" />
            </>
          )}

          <div className="flex gap-2 pt-1">
            <button onClick={runRequest} disabled={loading}
              className="flex-1 btn-3d rounded-full font-semibold flex items-center justify-center gap-2 disabled:opacity-60 min-h-[48px]">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />} Send request
            </button>
            <button onClick={copyUrl} aria-label="Copy request URL"
              className="btn-ghost px-4 rounded-full inline-flex items-center justify-center min-h-[48px] min-w-[48px]">
              {copied ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          <div className="text-[11px] font-mono text-muted-foreground p-3.5 rounded-xl bg-background/60 border border-border break-all leading-relaxed">
            <span className="text-primary font-semibold">GET</span> {buildUrl(true)}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Secrets are masked above. For real integrations, keep your key and
            App Password on your server — never in browser code.
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between min-h-[28px]">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Response</span>
            {status !== null && (
              <span className={`text-xs font-mono px-2.5 py-1 rounded-full ${status < 300 ? "bg-primary/15 text-primary" : "bg-destructive/15 text-destructive"}`}>
                HTTP {status}
              </span>
            )}
          </div>
          <pre className="code-window h-64 p-4 rounded-2xl text-[11.5px] font-mono overflow-auto whitespace-pre-wrap leading-relaxed">
            {response || <span className="text-muted-foreground">Response will appear here…</span>}
          </pre>
          {parsedQr && (
            <div className="flex justify-center p-4 rounded-2xl bg-white">
              <img src={parsedQr} alt="Generated UPI QR code" className="w-40 h-40" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, type = "text", inputMode }: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; type?: string; inputMode?: "decimal" | "numeric";
}) {
  return (
    <div>
      <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        autoComplete="off"
        className="w-full px-4 rounded-xl bg-input border border-border focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none text-sm font-mono min-h-[48px] transition"
      />
    </div>
  );
}
