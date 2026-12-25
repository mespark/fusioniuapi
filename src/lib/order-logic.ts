// Pure, dependency-free logic for auto-verify payment orders.
// Kept separate from server code so it can be unit-tested without a database,
// a mailbox, or any network access.

export type OrderStatus = "pending" | "paid" | "expired" | "failed";

export interface ParsedPaymentEmail {
  amountPaise: number | null;
  senderName: string | null;
  utr: string | null;
  txnId: string | null;
  messageId: string | null;
}

/** Convert a rupee amount (number or string) to integer paise. Null if invalid. */
export function amountToPaise(amount: unknown): number | null {
  if (typeof amount !== "number" && typeof amount !== "string") return null;
  const text = String(amount).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const [rupees, paise = ""] = text.split(".");
  const total = Number(rupees) * 100 + Number(paise.padEnd(2, "0"));
  if (!Number.isSafeInteger(total) || total <= 0) return null;
  return total;
}

export function paiseToAmount(paise: number): number {
  return Math.round(paise) / 100;
}

export function formatAmount(paise: number): string {
  return (Math.round(paise) / 100).toFixed(2);
}

/**
 * Candidate unique amounts for an order, in the order they should be tried.
 * The unique amount is the base amount plus 1..99 paise, so two buyers paying
 * the same price at the same time never produce identical payments:
 * Rs 100.00 orders become Rs 100.01, Rs 100.02, ...
 * A random starting point spreads concurrent allocations across the range so
 * simultaneous inserts rarely collide on the same candidate.
 */
export function uniqueAmountCandidates(basePaise: number, random: () => number = Math.random): number[] {
  const start = 1 + Math.floor(random() * 99);
  const out: number[] = [];
  for (let i = 0; i < 99; i++) {
    out.push(basePaise + ((start - 1 + i) % 99) + 1);
  }
  return out;
}

const AMOUNT_RE = /(?:₹|Rs\.?|INR)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/gi;

function amountsIn(text: string): number[] {
  const out: number[] = [];
  for (const match of text.matchAll(AMOUNT_RE)) {
    const paise = amountToPaise(match[1].replace(/,/g, ""));
    if (paise !== null) out.push(paise);
  }
  return out;
}

/**
 * Parse a FamPay "You received" confirmation email.
 * The subject line is trusted first because bodies often also contain a
 * wallet balance figure, which must never be mistaken for the paid amount.
 */
export function parsePaymentEmail(subject: string, body: string): ParsedPaymentEmail {
  const subjectAmounts = amountsIn(subject ?? "");
  const receivedMatch = (body ?? "").match(
    /(?:received|credited(?:\s+with)?|payment\s+of)\s*(?:₹|Rs\.?|INR)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i,
  );
  const bodyAmounts = amountsIn(body ?? "");

  let amountPaise: number | null = null;
  if (subjectAmounts.length > 0) amountPaise = subjectAmounts[0];
  else if (receivedMatch) amountPaise = amountToPaise(receivedMatch[1].replace(/,/g, ""));
  else if (bodyAmounts.length === 1) amountPaise = bodyAmounts[0];

  const senderMatch =
    (subject ?? "").match(/from\s+([A-Za-z][A-Za-z .'-]{1,40}?)(?:\s*$|\s*[.!])/i) ??
    (body ?? "").match(/from\s+([A-Z][A-Za-z .'-]{2,40})/);
  const utrMatch = (body ?? "").match(/\b(\d{12})\b/);
  const txnMatch = (body ?? "").match(/\b(FMPIB[A-Z0-9]+)\b/i);
  const messageIdMatch = (body ?? "").match(/^Message-ID:\s*<([^>]+)>/im);

  return {
    amountPaise,
    senderName: senderMatch ? senderMatch[1].trim().replace(/\s+/g, " ") : null,
    utr: utrMatch ? utrMatch[1] : null,
    txnId: txnMatch ? txnMatch[1].toUpperCase() : null,
    messageId: messageIdMatch ? messageIdMatch[1].trim() : null,
  };
}

export interface MatchInput {
  orderCreatedAtMs: number;
  orderExpiresAtMs: number;
  uniqueAmountPaise: number;
  emailDateMs: number;
  emailAmountPaise: number | null;
  /** Email delivery can lag the payment; accept mail stamped shortly after expiry. */
  graceMs?: number;
  /** Small clock-skew allowance for mail stamped just before order creation. */
  skewMs?: number;
}

export type MatchDecision =
  | { match: true }
  | { match: false; reason: "amount_mismatch" | "before_order" | "late_payment" | "unparsable_amount" };

export function decideEmailMatch(input: MatchInput): MatchDecision {
  const graceMs = input.graceMs ?? 2 * 60 * 1000;
  const skewMs = input.skewMs ?? 60 * 1000;
  if (input.emailAmountPaise === null) return { match: false, reason: "unparsable_amount" };
  if (input.emailAmountPaise !== input.uniqueAmountPaise) return { match: false, reason: "amount_mismatch" };
  if (input.emailDateMs < input.orderCreatedAtMs - skewMs) return { match: false, reason: "before_order" };
  if (input.emailDateMs > input.orderExpiresAtMs + graceMs) return { match: false, reason: "late_payment" };
  return { match: true };
}

/** True when an order should move from pending to expired at `nowMs`. */
export function isExpired(expiresAtMs: number, nowMs: number, graceMs = 2 * 60 * 1000): boolean {
  return nowMs > expiresAtMs + graceMs;
}

export function clampExpirySeconds(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return 600;
  return Math.min(3600, Math.max(60, Math.floor(n)));
}

export function isValidUpiId(upi: unknown): upi is string {
  return typeof upi === "string" && /^[\w.\-]{2,}@[a-zA-Z][\w.\-]*$/.test(upi.trim());
}

export function isValidWebhookUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    // Block obvious SSRF targets; the webhook is seller-controlled but must
    // never be usable to reach cloud metadata or private networks.
    if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return false;
    if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
      const [a, b] = host.split(".").map(Number);
      if (a === 10 || a === 127 || a === 0 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254)) {
        return false;
      }
    }
    if (host.includes(":")) return false;
    return true;
  } catch {
    return false;
  }
}

/** Constant-time string comparison for signatures and secrets. */
export function timingSafeEqualText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
