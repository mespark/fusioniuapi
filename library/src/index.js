// fusioniuapi — JavaScript client for fusioniuApi (UPI QR + payment verification).
// Zero dependencies. Works in Node 18+, browsers, and Telegram/WhatsApp bots.
// Made by Spark — https://mespark.in

const DEFAULT_BASE_URL = "https://fusioniuapi.mespark.in";

export class FusioniuError extends Error {
  constructor(message, { status = null, code = null, details = null, body = null } = {}) {
    super(message);
    this.name = "FusioniuError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.body = body;
  }
}

export class PaymentTimeoutError extends FusioniuError {
  constructor(order) {
    super(`Payment not confirmed before timeout (order ${order?.id ?? "unknown"})`, {
      code: "payment_timeout",
    });
    this.name = "PaymentTimeoutError";
    this.order = order;
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class FusioniuClient {
  /**
   * @param {object} options
   * @param {string} options.apiKey API key from your fusioniuApi dashboard.
   * @param {string} [options.baseUrl] Defaults to https://fusioniuapi.mespark.in
   * @param {string} [options.gmailEmail] Seller Gmail that receives FamPay emails.
   * @param {string} [options.gmailAppPassword] Gmail App Password (16 chars).
   *   Keep it on your server only — never ship it in browser code.
   * @param {Function} [options.fetch] Custom fetch implementation (testing).
   * @param {number} [options.timeoutMs] Per-request timeout, default 30000.
   */
  constructor(options = {}) {
    if (!options.apiKey) throw new FusioniuError("apiKey is required", { code: "missing_api_key" });
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl || DEFAULT_BASE_URL).replace(/\/$/, "");
    this.gmailEmail = options.gmailEmail || null;
    this.gmailAppPassword = options.gmailAppPassword || null;
    this.fetchImpl = options.fetch || globalThis.fetch;
    this.timeoutMs = options.timeoutMs ?? 30000;
    if (typeof this.fetchImpl !== "function") {
      throw new FusioniuError("No fetch implementation available; use Node 18+ or pass options.fetch", {
        code: "no_fetch",
      });
    }
  }

  async #request(path, { method = "GET", body = null, headers = {}, query = null } = {}) {
    const url = new URL(this.baseUrl + path);
    if (query) for (const [k, v] of Object.entries(query)) if (v != null) url.searchParams.set(k, String(v));
    let res;
    try {
      res = await this.fetchImpl(url.toString(), {
        method,
        headers: {
          authorization: `Bearer ${this.apiKey}`,
          ...(body ? { "content-type": "application/json" } : {}),
          ...headers,
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      throw new FusioniuError(`Network error calling fusioniuApi: ${err?.message ?? err}`, {
        code: "network_error",
      });
    }
    let data = null;
    try {
      data = await res.json();
    } catch {}
    if (!res.ok || data?.status === "error") {
      throw new FusioniuError(data?.message || `fusioniuApi request failed (${res.status})`, {
        status: res.status,
        code: data?.code || null,
        details: data?.details || null,
        body: data,
      });
    }
    return data;
  }

  /**
   * Create an auto-verify payment order. The buyer pays the exact
   * `payable_amount` shown in the QR (base amount + a few paise that identify
   * this order) and sends nothing back — no UTR needed.
   *
   * @param {object} input
   * @param {number} input.amount Price in INR, e.g. 100.
   * @param {string} input.upiId Seller UPI ID, e.g. "yourname@fam".
   * @param {string} input.payeeName Name shown in the UPI app.
   * @param {string} [input.webhookUrl] Public https URL notified on paid/expired.
   * @param {number} [input.expiresInSeconds] QR lifetime, 60-3600, default 600.
   * @param {object} [input.metadata] Your own data, echoed back (max 4 KB).
   * @param {string} [input.idempotencyKey] Safe-retry key; same key = same order.
   * @param {boolean} [input.storeGmailCredentials] Send the client's Gmail
   *   credentials to be stored encrypted server-side so webhooks fire without
   *   polling. Default true when credentials are configured on the client.
   * @returns {Promise<object>} Order with qr_image, payable_amount, expires_at,
   *   status_url and webhook_secret (when webhookUrl is set).
   */
  async createOrder(input = {}) {
    const storeCreds = input.storeGmailCredentials ?? Boolean(this.gmailEmail && this.gmailAppPassword);
    const body = {
      amount: input.amount,
      upiId: input.upiId,
      payeeName: input.payeeName,
      note: input.note,
      metadata: input.metadata,
      webhookUrl: input.webhookUrl,
      expiresInSeconds: input.expiresInSeconds,
      ...(storeCreds && this.gmailEmail
        ? { gmailEmail: this.gmailEmail, gmailAppPassword: this.gmailAppPassword }
        : {}),
    };
    const data = await this.#request("/api/public/orders", {
      method: "POST",
      body,
      headers: input.idempotencyKey ? { "idempotency-key": input.idempotencyKey } : {},
    });
    return data.data;
  }

  /** Current order status. Triggers a Gmail scan server-side when pending. */
  async getOrderStatus(orderId) {
    const headers = {};
    if (this.gmailEmail) headers["x-gmail-email"] = this.gmailEmail;
    if (this.gmailAppPassword) headers["x-gmail-app-password"] = this.gmailAppPassword;
    const data = await this.#request(`/api/public/orders/${encodeURIComponent(orderId)}`, { headers });
    return data.data;
  }

  /**
   * Poll until the order is paid or expired.
   * @param {string} orderId
   * @param {object} [options]
   * @param {number} [options.timeoutMs] Give up after this long (default: until QR expiry + 3 min).
   * @param {number} [options.pollIntervalMs] Default 4000.
   * @param {(order: object) => void} [options.onStatus] Called on every poll.
   * @returns {Promise<object>} The final order (status "paid" or "expired").
   */
  async waitForPayment(orderId, options = {}) {
    const pollIntervalMs = Math.max(2000, options.pollIntervalMs ?? 4000);
    const deadline = Date.now() + (options.timeoutMs ?? 15 * 60 * 1000);
    let lastOrder = null;
    let lastError = null;
    while (Date.now() < deadline) {
      try {
        lastOrder = await this.getOrderStatus(orderId);
        lastError = null;
        options.onStatus?.(lastOrder);
        if (lastOrder.status === "paid" || lastOrder.status === "expired" || lastOrder.status === "failed") {
          return lastOrder;
        }
      } catch (err) {
        // Transient network/server errors should not kill a payment wait.
        lastError = err;
        if (err instanceof FusioniuError && err.status && err.status < 500 && err.status !== 429) throw err;
      }
      await sleep(pollIntervalMs);
    }
    if (lastOrder) throw new PaymentTimeoutError(lastOrder);
    throw lastError ?? new PaymentTimeoutError(null);
  }

  /** Simple fixed-amount QR (legacy endpoint). Prefer createOrder for payments. */
  async generateQR({ upiId, amount, name }) {
    const data = await this.#request("/api/public/genqr", {
      query: { key: this.apiKey, upi: upiId, amount, name },
    });
    return data.data;
  }

  /**
   * Manual backup verification by UTR / FamPay txn ID (legacy endpoint).
   * Use when a buyer paid the wrong amount or after the QR expired.
   */
  async verifyPayment({ utr, txnId, amount }) {
    if (!this.gmailEmail || !this.gmailAppPassword) {
      throw new FusioniuError("gmailEmail and gmailAppPassword are required for verifyPayment", {
        code: "missing_gmail_credentials",
      });
    }
    const data = await this.#request("/api/public/check", {
      query: {
        key: this.apiKey,
        mail: this.gmailEmail,
        apppass: this.gmailAppPassword,
        amount,
        utr: utr || undefined,
        txnid: txnId || undefined,
      },
    });
    return data.data;
  }
}

export function createClient(options) {
  return new FusioniuClient(options);
}

/**
 * Verify a webhook signature header ("t=<unix>,v1=<hex hmac>").
 * @param {string} secret webhook_secret returned by createOrder.
 * @param {string} rawBody Exact request body text (do not re-stringify JSON).
 * @param {string} signatureHeader Value of the x-fusioniu-signature header.
 * @param {number} [toleranceSeconds] Reject old timestamps. Default 300.
 */
export async function verifyWebhookSignature(secret, rawBody, signatureHeader, toleranceSeconds = 300) {
  if (!secret || !rawBody || !signatureHeader) return false;
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((p) => {
      const i = p.indexOf("=");
      return [p.slice(0, i).trim(), p.slice(i + 1).trim()];
    }),
  );
  const timestamp = Number(parts.t);
  if (!Number.isFinite(timestamp) || !parts.v1) return false;
  if (Math.abs(Date.now() / 1000 - timestamp) > toleranceSeconds) return false;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(`${timestamp}.${rawBody}`));
  const expected = [...new Uint8Array(signature)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (expected.length !== parts.v1.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ parts.v1.charCodeAt(i);
  return diff === 0;
}

export default FusioniuClient;
