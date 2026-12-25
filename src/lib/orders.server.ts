// Server-only auto-verify payment order system.
//
// Flow: seller creates an order -> we allocate a UNIQUE payable amount
// (base + 1..99 paise) and return a QR for exactly that amount -> buyer pays,
// sends nothing back -> a status check (or the sweep endpoint) scans the
// seller's Gmail for the FamPay "You received" email with that exact amount
// and marks the order paid. One email/UTR can pay one order, ever.
//
// Gmail credentials: either supplied per status-check in headers (never
// stored), or supplied once at order creation and stored AES-256-GCM
// encrypted so the sweep endpoint can scan in the background and fire
// webhooks without the seller polling.
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";
import QRCode from "qrcode";
import { admin, validateApiKey } from "@/lib/api-auth.server";
import {
  amountToPaise,
  clampExpirySeconds,
  decideEmailMatch,
  formatAmount,
  isExpired,
  isValidUpiId,
  isValidWebhookUrl,
  parsePaymentEmail,
  paiseToAmount,
  uniqueAmountCandidates,
} from "@/lib/order-logic";

export type ApiAuth = { id: string; user_id: string; email: string };

const GRACE_MS = 2 * 60 * 1000;
const MAX_AMOUNT_PAISE = 200_000 * 100;
const WEBHOOK_BACKOFF_SECONDS = [60, 300, 1800, 7200, 43200];

export function jsonResponse(body: unknown, status = 200, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "authorization, x-api-key, content-type, idempotency-key, x-gmail-email, x-gmail-app-password",
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "cache-control": "no-store",
      ...extraHeaders,
    },
  });
}

export function errorResponse(status: number, code: string, message: string, details?: string) {
  return jsonResponse({ status: "error", code, message, ...(details ? { details } : {}), dev: "@btwspark" }, status);
}

/** API key from Authorization: Bearer, x-api-key header, or ?key= (legacy). */
export function apiKeyFromRequest(request: Request): string | null {
  const auth = request.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) return auth.slice(7).trim();
  const header = request.headers.get("x-api-key");
  if (header) return header.trim();
  return new URL(request.url).searchParams.get("key")?.trim() ?? null;
}

export async function requireApiKey(
  request: Request,
): Promise<{ ok: true; auth: ApiAuth } | { ok: false; response: Response }> {
  const result = await validateApiKey(apiKeyFromRequest(request), request);
  if (!result.ok) {
    return { ok: false, response: errorResponse(result.status, "api_key_error", result.message, result.details) };
  }
  return { ok: true, auth: result.row };
}

// Basic per-instance rate limiting. Serverless instances each keep their own
// counters, so this blunts abuse rather than enforcing a hard global quota;
// the DB unique constraints remain the real safety net.
const rateBuckets = new Map<string, number[]>();
export function rateLimited(bucket: string, limit: number, windowMs = 60_000): boolean {
  const now = Date.now();
  const hits = (rateBuckets.get(bucket) ?? []).filter((t) => now - t < windowMs);
  hits.push(now);
  rateBuckets.set(bucket, hits);
  if (rateBuckets.size > 5000) rateBuckets.clear();
  return hits.length > limit;
}

// ---------- credential encryption ----------
function credentialKey(): Buffer | null {
  const secret = process.env.ORDER_CREDENTIAL_SECRET;
  if (!secret) return null;
  return createHash("sha256").update(secret).digest();
}

export function encryptSecret(plain: string): string | null {
  const key = credentialKey();
  if (!key) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), enc.toString("base64")].join(".");
}

export function decryptSecret(stored: string | null | undefined): string | null {
  const key = credentialKey();
  if (!key || !stored) return null;
  try {
    const [version, iv, tag, data] = stored.split(".");
    if (version !== "v1") return null;
    const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64"));
    decipher.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

// ---------- webhook signing ----------
function webhookMasterSecret(): string {
  return process.env.ORDER_WEBHOOK_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "fusioniuapi-dev-secret";
}

/** Per-order webhook secret, derived server-side; returned once at creation. */
export function webhookSecretForOrder(orderId: string): string {
  return "whsec_" + createHmac("sha256", webhookMasterSecret()).update(`order:${orderId}`).digest("hex");
}

export function signWebhook(secret: string, timestampSeconds: number, body: string): string {
  const sig = createHmac("sha256", secret).update(`${timestampSeconds}.${body}`).digest("hex");
  return `t=${timestampSeconds},v1=${sig}`;
}

export function orderView(order: any, origin: string) {
  return {
    id: order.id,
    status: order.status,
    upi_id: order.upi_id,
    payee_name: order.payee_name,
    amount: paiseToAmount(order.base_amount_paise),
    payable_amount: paiseToAmount(order.unique_amount_paise),
    payable_amount_text: formatAmount(order.unique_amount_paise),
    note: order.note ?? null,
    metadata: order.metadata ?? {},
    created_at: order.created_at,
    expires_at: order.expires_at,
    paid_at: order.paid_at ?? null,
    sender_name: order.sender_name ?? null,
    utr: order.utr ?? null,
    txn_id: order.txn_id ?? null,
    failure_reason: order.failure_reason ?? null,
    status_url: `${origin}/api/public/orders/${order.id}`,
  };
}

async function qrForOrder(order: any): Promise<{ qr_image: string; upi_uri: string }> {
  const upiUri =
    `upi://pay?pa=${encodeURIComponent(order.upi_id)}&pn=${encodeURIComponent(order.payee_name)}` +
    `&am=${formatAmount(order.unique_amount_paise)}&cu=INR&tn=${encodeURIComponent("Order " + String(order.id).slice(0, 8))}`;
  const qr_image = await QRCode.toDataURL(upiUri, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 480,
    color: { dark: "#0a1024", light: "#ffffff" },
  });
  return { qr_image, upi_uri: upiUri };
}

async function expireStaleOrders(sb: any, upiId?: string) {
  let query = sb
    .from("payment_orders")
    .update({ status: "expired", failure_reason: "expired_unpaid", webhook_next_retry_at: new Date().toISOString() })
    .eq("status", "pending")
    .lt("expires_at", new Date(Date.now() - GRACE_MS).toISOString());
  if (upiId) query = query.eq("upi_id", upiId);
  await query;
}

export interface CreateOrderInput {
  amount?: unknown;
  upiId?: unknown;
  payeeName?: unknown;
  note?: unknown;
  metadata?: unknown;
  webhookUrl?: unknown;
  expiresInSeconds?: unknown;
  gmailEmail?: unknown;
  gmailAppPassword?: unknown;
  idempotencyKey?: string | null;
}

export async function createOrder(auth: ApiAuth, input: CreateOrderInput, origin: string): Promise<Response> {
  if (rateLimited(`create:${auth.id}`, 30)) {
    return errorResponse(429, "rate_limited", "Too many orders created. Wait a minute and retry.");
  }
  const basePaise = amountToPaise(input.amount);
  if (basePaise === null || basePaise > MAX_AMOUNT_PAISE) {
    return errorResponse(400, "invalid_amount", "amount must be a positive INR amount with at most 2 decimals");
  }
  if (!isValidUpiId(input.upiId)) return errorResponse(400, "invalid_upi", "upiId is not a valid UPI ID");
  const upiId = (input.upiId as string).trim().toLowerCase();
  const payeeName = typeof input.payeeName === "string" ? input.payeeName.trim().slice(0, 80) : "";
  if (!payeeName) return errorResponse(400, "invalid_name", "payeeName is required");
  if (input.webhookUrl != null && input.webhookUrl !== "" && !isValidWebhookUrl(input.webhookUrl)) {
    return errorResponse(400, "invalid_webhook_url", "webhookUrl must be a public https URL");
  }
  const metadata =
    input.metadata && typeof input.metadata === "object" && !Array.isArray(input.metadata)
      ? (input.metadata as Record<string, unknown>)
      : {};
  if (JSON.stringify(metadata).length > 4000) {
    return errorResponse(400, "metadata_too_large", "metadata must be under 4 KB");
  }

  const gmailEmail = typeof input.gmailEmail === "string" ? input.gmailEmail.trim().toLowerCase() : "";
  const gmailAppPassword =
    typeof input.gmailAppPassword === "string" ? input.gmailAppPassword.replace(/\s+/g, "") : "";
  if ((gmailEmail && !gmailAppPassword) || (!gmailEmail && gmailAppPassword)) {
    return errorResponse(400, "gmail_credentials_incomplete", "Send both gmailEmail and gmailAppPassword, or neither");
  }
  let encryptedPassword: string | null = null;
  if (gmailEmail) {
    encryptedPassword = encryptSecret(gmailAppPassword);
    if (!encryptedPassword) {
      return errorResponse(
        503,
        "credential_storage_unavailable",
        "Server cannot store Gmail credentials yet (ORDER_CREDENTIAL_SECRET not set). " +
          "Create the order without credentials and poll status with x-gmail-email / x-gmail-app-password headers.",
      );
    }
  }

  const sb = admin();
  const idempotencyKey = input.idempotencyKey?.trim().slice(0, 200) || null;

  if (idempotencyKey) {
    const { data: existing } = await sb
      .from("payment_orders")
      .select("*")
      .eq("api_key_id", auth.id)
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();
    if (existing) {
      if (existing.base_amount_paise !== basePaise || existing.upi_id !== upiId) {
        return errorResponse(409, "idempotency_conflict", "This idempotency key was already used with different order details");
      }
      const qr = await qrForOrder(existing);
      return jsonResponse({
        status: "success",
        idempotent_replay: true,
        data: { ...orderView(existing, origin), ...qr, webhook_secret: existing.webhook_url ? webhookSecretForOrder(existing.id) : null },
        dev: "@btwspark",
      });
    }
  }

  // Free unique amounts held by orders that already expired.
  await expireStaleOrders(sb, upiId);

  const expiresAt = new Date(Date.now() + clampExpirySeconds(input.expiresInSeconds) * 1000).toISOString();
  let lastError: any = null;
  for (const uniquePaise of uniqueAmountCandidates(basePaise)) {
    const { data: order, error } = await sb
      .from("payment_orders")
      .insert({
        api_key_id: auth.id,
        user_id: auth.user_id,
        idempotency_key: idempotencyKey,
        upi_id: upiId,
        payee_name: payeeName,
        base_amount_paise: basePaise,
        unique_amount_paise: uniquePaise,
        note: typeof input.note === "string" ? input.note.slice(0, 200) : null,
        metadata,
        gmail_email: gmailEmail || null,
        gmail_app_password_encrypted: encryptedPassword,
        webhook_url: typeof input.webhookUrl === "string" && input.webhookUrl ? input.webhookUrl : null,
        expires_at: expiresAt,
      })
      .select("*")
      .single();
    if (!error && order) {
      const qr = await qrForOrder(order);
      return jsonResponse(
        {
          status: "success",
          data: {
            ...orderView(order, origin),
            ...qr,
            webhook_secret: order.webhook_url ? webhookSecretForOrder(order.id) : null,
            instructions:
              `Ask the buyer to pay exactly Rs ${formatAmount(uniquePaise)} before the QR expires. ` +
              "The extra paise identify this order; do not round the amount.",
          },
          dev: "@btwspark",
        },
        201,
      );
    }
    lastError = error;
    if (error?.code === "23505") {
      // Either the unique amount was just taken (try the next paise value) or
      // a concurrent request with the same idempotency key won the race.
      if (idempotencyKey) {
        const { data: raced } = await sb
          .from("payment_orders")
          .select("*")
          .eq("api_key_id", auth.id)
          .eq("idempotency_key", idempotencyKey)
          .maybeSingle();
        if (raced) {
          const qr = await qrForOrder(raced);
          return jsonResponse({
            status: "success",
            idempotent_replay: true,
            data: { ...orderView(raced, origin), ...qr, webhook_secret: raced.webhook_url ? webhookSecretForOrder(raced.id) : null },
            dev: "@btwspark",
          });
        }
      }
      continue;
    }
    if (error?.code === "42P01" || /payment_orders/.test(String(error?.message ?? ""))) {
      return errorResponse(503, "orders_not_migrated", "Payment orders table is not set up yet. Run the payment_orders migration in Supabase.");
    }
    return errorResponse(500, "order_create_failed", "Could not create order", String(error?.message ?? error));
  }

  return errorResponse(
    409,
    "amount_pool_exhausted",
    "All 99 unique amounts for this price are in use right now. Retry after a pending order expires (max 10 minutes by default).",
    String(lastError?.message ?? ""),
  );
}

interface ScanResult {
  order: any;
  scanError?: string;
  latePayment?: boolean;
}

async function scanGmailForOrder(order: any, gmailEmail: string, appPassword: string): Promise<ScanResult> {
  const sb = admin();
  const fullEmail = gmailEmail.includes("@") ? gmailEmail : `${gmailEmail}@gmail.com`;
  const { ImapFlow } = await import("imapflow");
  const client = new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: { user: fullEmail, pass: appPassword.replace(/\s+/g, "") },
    logger: false,
  });

  try {
    await client.connect();
  } catch {
    await sb.from("payment_orders").update({ failure_reason: "gmail_auth_failed" }).eq("id", order.id).eq("status", "pending");
    return { order, scanError: "gmail_auth_failed" };
  }

  try {
    const lock = await client.getMailboxLock("INBOX");
    try {
      const since = new Date(new Date(order.created_at).getTime() - 24 * 60 * 60 * 1000);
      const uids = await client.search({ since, subject: "You received" }, { uid: true });
      const sorted = [...(Array.isArray(uids) ? uids : [])].sort((a, b) => b - a).slice(0, 100);

      let latePayment = false;
      for (const uid of sorted) {
        const msg: any = await client.fetchOne(String(uid), { source: true, envelope: true }, { uid: true });
        if (!msg?.source) continue;
        const body = msg.source.toString("utf8");
        const subject = msg.envelope?.subject ?? "";
        const parsed = parsePaymentEmail(subject, body);
        const emailDate = msg.envelope?.date ? new Date(msg.envelope.date) : new Date();
        const decision = decideEmailMatch({
          orderCreatedAtMs: new Date(order.created_at).getTime(),
          orderExpiresAtMs: new Date(order.expires_at).getTime(),
          uniqueAmountPaise: order.unique_amount_paise,
          emailDateMs: emailDate.getTime(),
          emailAmountPaise: parsed.amountPaise,
          graceMs: GRACE_MS,
        });
        if (!decision.match) {
          if (decision.reason === "late_payment") latePayment = true;
          continue;
        }

        const identifier = (
          parsed.utr ??
          parsed.txnId ??
          "email:" + createHash("sha256").update(parsed.messageId ?? `${fullEmail}:${uid}:${emailDate.toISOString()}`).digest("hex")
        ).toLowerCase();

        // Global one-time claim, shared with the manual /check endpoint so the
        // same payment can never verify twice through different routes.
        const { error: claimError } = await sb.from("verified_transactions").insert({
          identifier,
          kind: parsed.utr ? "utr" : parsed.txnId ? "txnid" : "email",
          amount: paiseToAmount(order.unique_amount_paise),
          verified_by_key: order.api_key_id,
          verified_by_email: fullEmail,
        });
        if (claimError) {
          if (claimError.code === "23505") continue; // already used elsewhere
          return { order, scanError: "claim_failed" };
        }

        const { data: paid } = await sb
          .from("payment_orders")
          .update({
            status: "paid",
            paid_at: emailDate.toISOString(),
            sender_name: parsed.senderName,
            utr: parsed.utr,
            txn_id: parsed.txnId,
            matched_identifier: identifier,
            failure_reason: null,
            webhook_next_retry_at: order.webhook_url ? new Date().toISOString() : null,
          })
          .eq("id", order.id)
          .eq("status", "pending")
          .select("*")
          .maybeSingle();

        const finalOrder = paid ?? (await sb.from("payment_orders").select("*").eq("id", order.id).single()).data;
        if (finalOrder?.status === "paid") await deliverWebhook(finalOrder, "order.paid");
        return { order: finalOrder ?? order };
      }

      if (latePayment) {
        const { data: expired } = await sb
          .from("payment_orders")
          .update({
            status: "expired",
            failure_reason: "late_payment_detected",
            webhook_next_retry_at: order.webhook_url ? new Date().toISOString() : null,
          })
          .eq("id", order.id)
          .eq("status", "pending")
          .select("*")
          .maybeSingle();
        const finalOrder = expired ?? order;
        if (expired) await deliverWebhook(finalOrder, "order.expired");
        return { order: finalOrder, latePayment: true };
      }
      return { order };
    } finally {
      lock.release();
    }
  } catch {
    return { order, scanError: "mailbox_scan_failed" };
  } finally {
    try {
      await client.logout();
    } catch {}
  }
}

export async function deliverWebhook(order: any, event: "order.paid" | "order.expired"): Promise<void> {
  if (!order?.webhook_url || order.webhook_delivered_at) return;
  const sb = admin();
  const payload = {
    event,
    event_id: `${order.id}:${order.status}`,
    order: orderView(order, new URL(order.webhook_url).origin),
    sent_at: new Date().toISOString(),
  };
  const body = JSON.stringify(payload);
  const timestamp = Math.floor(Date.now() / 1000);
  let statusCode: number | null = null;
  try {
    const res = await fetch(order.webhook_url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-fusioniu-event": event,
        "x-fusioniu-signature": signWebhook(webhookSecretForOrder(order.id), timestamp, body),
      },
      body,
      signal: AbortSignal.timeout(8000),
      redirect: "manual",
    });
    statusCode = res.status;
  } catch {
    statusCode = null;
  }

  const attempts = (order.webhook_attempts ?? 0) + 1;
  const delivered = statusCode !== null && statusCode >= 200 && statusCode < 300;
  const backoff = WEBHOOK_BACKOFF_SECONDS[Math.min(attempts - 1, WEBHOOK_BACKOFF_SECONDS.length - 1)];
  await sb
    .from("payment_orders")
    .update({
      webhook_attempts: attempts,
      webhook_last_status: statusCode,
      webhook_delivered_at: delivered ? new Date().toISOString() : null,
      webhook_next_retry_at:
        delivered || attempts > WEBHOOK_BACKOFF_SECONDS.length
          ? null
          : new Date(Date.now() + backoff * 1000).toISOString(),
    })
    .eq("id", order.id);
}

export async function getOrderStatus(
  auth: ApiAuth,
  orderId: string,
  origin: string,
  headerCreds: { email: string | null; appPassword: string | null },
): Promise<Response> {
  if (rateLimited(`status:${auth.id}`, 300)) {
    return errorResponse(429, "rate_limited", "Too many status checks. Poll every 3-5 seconds, not faster.");
  }
  const sb = admin();
  const { data: order, error } = await sb
    .from("payment_orders")
    .select("*")
    .eq("id", orderId)
    .eq("api_key_id", auth.id)
    .maybeSingle();
  if (error?.code === "42P01" || /payment_orders/.test(String(error?.message ?? ""))) {
    return errorResponse(503, "orders_not_migrated", "Payment orders table is not set up yet. Run the payment_orders migration in Supabase.");
  }
  if (!order) return errorResponse(404, "order_not_found", "No such order for this API key");

  let current = order;
  let scanError: string | undefined;
  let latePayment = false;

  if (current.status === "pending") {
    const email = headerCreds.email || current.gmail_email;
    const password = headerCreds.appPassword || decryptSecret(current.gmail_app_password_encrypted);
    const lastScan = current.last_scan_at ? new Date(current.last_scan_at).getTime() : 0;
    const scanDue = Date.now() - lastScan >= 4000;

    if (email && password && scanDue) {
      // Claim the scan slot so parallel polls do not open many IMAP sessions.
      const { data: claimed } = await sb
        .from("payment_orders")
        .update({ last_scan_at: new Date().toISOString(), scan_count: (current.scan_count ?? 0) + 1 })
        .eq("id", current.id)
        .eq("status", "pending")
        .or(`last_scan_at.is.null,last_scan_at.lt.${new Date(Date.now() - 4000).toISOString()}`)
        .select("*")
        .maybeSingle();
      if (claimed) {
        const result = await scanGmailForOrder(claimed, email, password);
        current = result.order;
        scanError = result.scanError;
        latePayment = Boolean(result.latePayment);
      }
    } else if (!email || !password) {
      scanError = "gmail_credentials_missing";
    }

    if (current.status === "pending" && isExpired(new Date(current.expires_at).getTime(), Date.now(), GRACE_MS)) {
      const { data: expired } = await sb
        .from("payment_orders")
        .update({
          status: "expired",
          failure_reason: current.failure_reason ?? "expired_unpaid",
          webhook_next_retry_at: current.webhook_url ? new Date().toISOString() : null,
        })
        .eq("id", current.id)
        .eq("status", "pending")
        .select("*")
        .maybeSingle();
      if (expired) {
        current = expired;
        await deliverWebhook(current, "order.expired");
      }
    }
  }

  return jsonResponse({
    status: "success",
    data: {
      ...orderView(current, origin),
      ...(scanError ? { scan_error: scanError } : {}),
      ...(latePayment ? { late_payment_detected: true } : {}),
      poll_after_seconds: current.status === "pending" ? 4 : null,
    },
    dev: "@btwspark",
  });
}

/** Background pass: expire orders, scan stored-credential orders, retry webhooks. */
export async function sweepOrders(limit = 20): Promise<{ scanned: number; expired: number; webhooks: number }> {
  const sb = admin();
  await expireStaleOrders(sb);

  const { data: pending } = await sb
    .from("payment_orders")
    .select("*")
    .eq("status", "pending")
    .not("gmail_app_password_encrypted", "is", null)
    .order("expires_at", { ascending: true })
    .limit(limit);

  let scanned = 0;
  for (const order of pending ?? []) {
    const password = decryptSecret(order.gmail_app_password_encrypted);
    if (!order.gmail_email || !password) continue;
    scanned++;
    await scanGmailForOrder(order, order.gmail_email, password);
  }

  const { data: dueWebhooks } = await sb
    .from("payment_orders")
    .select("*")
    .in("status", ["paid", "expired"])
    .not("webhook_url", "is", null)
    .is("webhook_delivered_at", null)
    .lte("webhook_next_retry_at", new Date().toISOString())
    .limit(limit);

  let webhooks = 0;
  for (const order of dueWebhooks ?? []) {
    webhooks++;
    await deliverWebhook(order, order.status === "paid" ? "order.paid" : "order.expired");
  }

  const { count } = await sb
    .from("payment_orders")
    .select("id", { count: "exact", head: true })
    .eq("status", "expired");
  return { scanned, expired: count ?? 0, webhooks };
}
