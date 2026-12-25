<div align="center">

# fusioniuApi

**UPI payments that verify themselves.**

Create an order, show the QR, and the payment is confirmed automatically —
the buyer sends nothing back. No UTR to copy, no screenshot to check,
no payment gateway to sign up for.

[![Live](https://img.shields.io/badge/Live-fusioniuapi.mespark.in-2dd4c4?style=for-the-badge)](https://fusioniuapi.mespark.in)
[![Docs](https://img.shields.io/badge/Docs-API%20Reference-3ef0b8?style=for-the-badge)](https://fusioniuapi.mespark.in/docs)
[![License: MIT](https://img.shields.io/badge/License-MIT-8b7cff?style=for-the-badge)](./LICENSE)
[![Made by Spark](https://img.shields.io/badge/Made%20by-Spark-2dd4c4?style=for-the-badge)](https://mespark.in)

</div>

---

## What it is

**fusioniuApi** is a free, open-source API that lets small sellers, websites
and Telegram/WhatsApp bots accept UPI payments and verify them
**automatically**, without a payment gateway.

Money goes directly from the buyer to the seller's own UPI ID.
fusioniuApi only verifies that the payment arrived, by matching the FamPay
confirmation email in the seller's Gmail inbox.

> **Important — honest limits.** This is **not a payment gateway**.
> Verification trusts the confirmation email in the seller's inbox and can
> take seconds to 1–2 minutes. Read [Limitations](#limitations) before using
> it for real money.

## How auto-verification works

1. **Your server creates an order** for your price, for example ₹100,
   using your free API key.
2. **The API returns a QR for a unique amount** — ₹100.01, ₹100.02, and so
   on. The extra paise are the order's fingerprint, so two buyers paying the
   same price at the same time can never be mixed up. This is enforced by a
   database constraint, not by chance.
3. **The buyer pays the exact amount** shown in the QR and closes the app.
   They send nothing back — no UTR, no transaction ID, no screenshot.
   (They must not round ₹100.01 to ₹100.)
4. **The payment email is matched.** The API watches the seller's Gmail for
   the FamPay “You received ₹100.01” email and marks the order `paid`.
5. **You get told.** Poll the order status every 3–5 seconds, use
   `waitForPayment()` from the library, or receive a signed webhook.
   Then deliver the product.
6. **The QR expires** after 10 minutes by default (configurable, 60–3600
   seconds). A late payment is reported as `expired` with
   `late_payment_detected` and is never silently accepted.

One payment can verify exactly one order, ever — across both the
auto-verify system and the manual backup check.

## Features

- **Unique-amount orders** — same-price buyers never mix up
- **Auto-verification** from the seller's Gmail (IMAP), no buyer input
- **Signed webhooks** (`order.paid` / `order.expired`, HMAC-SHA256) with
  automatic retries and backoff
- **Idempotency keys** — safe retries, no duplicate orders
- **Order expiry** with honest late-payment reporting
- **Duplicate protection** — one email/UTR verifies once, database-enforced
- **Rate limiting** on public endpoints
- **Legacy endpoints** — plain QR generation and manual UTR/txn verification
  as a backup path
- **JavaScript library** with zero dependencies — [`npm install fusioniuapi`](https://www.npmjs.com/package/fusioniuapi)
- **Free API keys**, dashboard with request activity, open source (MIT)

## Quick start

### 1. Get a free API key

Sign up at [fusioniuapi.mespark.in](https://fusioniuapi.mespark.in), then
create a key from the dashboard. Every API call needs a key — there is no
unauthenticated access.

You also need a Gmail
[App Password](https://fusioniuapi.mespark.in/app-password) for the inbox
that receives FamPay payment emails. Use a **dedicated Gmail account** that
only receives payment emails, and keep the App Password on your server only.

### 2. Use the JavaScript library

Install it from npm — [npmjs.com/package/fusioniuapi](https://www.npmjs.com/package/fusioniuapi):

```bash
npm install fusioniuapi
```

```js
import { FusioniuClient } from "fusioniuapi";

const payments = new FusioniuClient({
  apiKey: process.env.FUSIONIU_API_KEY,                    // free key from the dashboard
  gmailEmail: process.env.SELLER_GMAIL,                    // inbox receiving FamPay emails
  gmailAppPassword: process.env.SELLER_GMAIL_APP_PASSWORD, // server only!
});

// Buyer clicked "Pay ₹100"
const order = await payments.createOrder({
  amount: 100,
  upiId: "yourname@fam",
  payeeName: "My Store",
  idempotencyKey: "cart-42", // safe retries, no duplicate orders
});

// Show order.qr_image. The buyer pays order.payable_amount exactly
// (for example ₹100.01 — tell them not to round it).

const final = await payments.waitForPayment(order.id);
if (final.status === "paid") {
  console.log("Paid by", final.sender_name, "UTR", final.utr);
  // deliver the product
}
```

Works the same in a Telegram bot — see
[`library/examples/`](./library/examples) and the
[library README](./library/README.md).

### 3. Or call the REST API directly

```bash
curl -X POST https://fusioniuapi.mespark.in/api/public/orders \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Idempotency-Key: cart-42" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 100,
    "upiId": "yourname@fam",
    "payeeName": "My Store",
    "gmailEmail": "seller@gmail.com",
    "gmailAppPassword": "abcd efgh ijkl mnop"
  }'
```

## API reference

Base URL: `https://fusioniuapi.mespark.in`

| Method & path | What it does | Auth |
|---|---|---|
| `POST /api/public/orders` | Create an auto-verify order (recommended) | `Authorization: Bearer KEY` |
| `GET /api/public/orders/:id` | Order status: `pending` / `paid` / `expired` / `failed` | `Authorization: Bearer KEY` |
| `POST /api/public/orders-sweep` | Background Gmail scan + webhook retries (run every minute from cron) | `Authorization: Bearer CRON_SECRET` |
| `GET /api/public/genqr` | Legacy: plain fixed-amount UPI QR | `?key=KEY` |
| `GET /api/public/check` | Legacy: manual verification by UTR or FamPay txn ID | `?key=KEY` |

Full documentation with examples in cURL, Python, JavaScript and HTML:
**[fusioniuapi.mespark.in/docs](https://fusioniuapi.mespark.in/docs)**

### Create an auto-verify order

```
POST /api/public/orders
Authorization: Bearer YOUR_API_KEY
Idempotency-Key: cart-42            (optional, recommended)
Content-Type: application/json

{
  "amount": 100,
  "upiId": "yourname@fam",
  "payeeName": "My Store",
  "webhookUrl": "https://your-site.example.com/webhook",   // optional
  "expiresInSeconds": 600,                                  // 60–3600
  "metadata": { "cart_id": "42" },                          // optional, echoed back
  "gmailEmail": "seller@gmail.com",                         // optional, see below
  "gmailAppPassword": "abcd efgh ijkl mnop"                 // optional, see below
}
```

Response `201`: order `id`, unique `payable_amount`, `qr_image` (base64
PNG), `upi_uri`, `expires_at`, `status_url`, and `webhook_secret` when a
webhook URL was given.

**Gmail credentials** can be supplied two ways:

- **Stored (for webhooks):** send them at order creation. The App Password
  is stored AES-256-GCM encrypted (`ORDER_CREDENTIAL_SECRET`) and used by
  the background sweep so webhooks fire without anyone polling.
- **Per poll (nothing stored):** omit them at creation and send
  `x-gmail-email` / `x-gmail-app-password` headers on status checks.

Secrets always travel in headers or the request body — never in the URL.

### Order status

```
GET /api/public/orders/ORDER_ID
Authorization: Bearer YOUR_API_KEY
```

A pending check triggers a throttled Gmail scan. Poll every 3–5 seconds.
Paid orders include `sender_name`, `utr`, `txn_id` and `paid_at`.

### Webhooks

With `webhookUrl` set, `order.paid` / `order.expired` events are POSTed as
JSON with an `x-fusioniu-signature: t=<unix>,v1=<hmac>` header
(HMAC-SHA256 over `timestamp.body`, key = the order's `webhook_secret`).
Verify with `verifyWebhookSignature()` from the library. Deliveries retry
with backoff (1m, 5m, 30m, 2h, 12h) and can repeat — make your handler
idempotent and treat the status endpoint as the source of truth.

Background scanning and webhook retries run through
`POST /api/public/orders-sweep` with `Authorization: Bearer $CRON_SECRET`;
call it every minute from any cron service.

### Legacy endpoints (still supported)

```
GET /api/public/genqr?key=KEY&upi=yourname@fam&amount=10&name=My%20Store
GET /api/public/check?key=KEY&mail=you@gmail.com&apppass=APP_PASSWORD&utr=UTR&amount=10
```

`genqr` makes a plain fixed-amount QR. `check` verifies manually by UTR
(payments from other apps) or FamPay txn ID (FamPay → FamPay) — the backup
path when a buyer paid the rounded amount or paid after the QR expired.
Note the legacy `check` takes the App Password in the query string, which
can land in logs; prefer orders, and use a dedicated Gmail inbox.

### Edge cases, handled

| Case | Behaviour |
|---|---|
| Two buyers, same price, same second | Different unique amounts; no mix-up (database-enforced) |
| 99 pending orders at the same price/UPI | `409 amount_pool_exhausted`; retry after one expires |
| Buyer pays the rounded amount | Not auto-verified; settle via manual `check` with their UTR |
| Payment after expiry | `expired` + `late_payment_detected`; payment not consumed |
| Same payment email twice | One email/UTR pays one order, ever (unique database constraint) |
| Duplicate create request | Same `Idempotency-Key` returns the same order |
| Gmail login fails | Stays `pending` with `scan_error: "gmail_auth_failed"` |
| Webhook receiver down | Retried with backoff; status endpoint always tells the truth |

### Status codes

| Code | Meaning |
|---|---|
| 200 / 201 | OK / order created |
| 400 | Invalid parameters |
| 401 | Missing/invalid API key, or Gmail login failed (legacy check) |
| 403 | API key disabled or account blocked |
| 404 | Order/transaction not found |
| 409 | Already verified, amount mismatch, idempotency conflict, amount pool exhausted |
| 429 | Rate limited — slow down |
| 503 | Orders migration or server secret not configured |

## Library

The JavaScript client lives in [`library/`](./library) — zero dependencies,
Node 18+, MIT — and is published on npm as
[`fusioniuapi`](https://www.npmjs.com/package/fusioniuapi):

```bash
npm install fusioniuapi
```

| Function | What it does |
|---|---|
| `createOrder({ amount, upiId, payeeName, ... })` | Create an auto-verify order; returns QR + unique payable amount |
| `getOrderStatus(orderId)` | Current status; triggers a Gmail scan when pending |
| `waitForPayment(orderId, { onStatus, timeoutMs })` | Poll until paid/expired |
| `generateQR({ upiId, amount, name })` | Plain fixed-amount QR (legacy) |
| `verifyPayment({ utr \| txnId, amount })` | Manual backup check (legacy) |
| `verifyWebhookSignature(secret, rawBody, header)` | Check a webhook is genuine |

See the [library README](./library/README.md) for full usage, including
website and Telegram bot examples.

## Android app

Prefer an app on your phone? Download the fusioniuApi Android app:

**[Download the Android app (APK)](https://fusioniuapi.mespark.in/download/apk)**

It is a lightweight WebView app of the live website, so your dashboard, API
keys and docs are one tap away and every website update appears in the app
automatically — no reinstall needed. First launch needs internet. Android
may show an "unknown app" warning during install; that is normal for apps
downloaded outside the Play Store.

## Tech stack

TanStack Start + React 19, Supabase (Postgres, Auth, RLS), `imapflow`
(Gmail IMAP), `qrcode`, Tailwind CSS v4, Nitro on Vercel.

## Self-hosting

```bash
git clone https://github.com/mespark/fusioniuapi.git
cd fusioniuapi
bun install
cp .env.example .env   # fill in your values
bun run dev
```

**Database:** on a fresh Supabase project, run `supabase/setup.sql`
(replace the admin email first), then run every file in
`supabase/migrations/` that is newer than your schema. In particular,
`supabase/migrations/20261225120000_payment_orders.sql` adds the
auto-verify orders tables to existing projects.

**Environment variables** (see [`.env.example`](./.env.example)):

| Variable | Purpose |
|---|---|
| `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` | Supabase project (server) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role — server only, never expose |
| `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase project (browser) |
| `GMAIL_USER` / `GMAIL_APP_PASSWORD` | Gmail account that sends signup OTP emails |
| `ORDER_CREDENTIAL_SECRET` | Long random secret; encrypts stored seller Gmail App Passwords (AES-256-GCM). Changing it makes previously stored credentials unreadable |
| `ORDER_WEBHOOK_SECRET` | Optional master secret for per-order webhook signing keys |
| `CRON_SECRET` | Secret for `POST /api/public/orders-sweep` |

**Background sweep:** schedule `POST /api/public/orders-sweep` every minute
with `Authorization: Bearer $CRON_SECRET` (any cron service) so stored-
credential orders are scanned and webhooks retry even when nobody polls.

## Security notes

- API keys can be disabled per user; blocked accounts are rejected.
- Stored Gmail App Passwords are AES-256-GCM encrypted at rest; the manual
  legacy endpoint never stores them.
- Keep the Gmail App Password **server-only** — never in browser code, a
  mobile app, or a public repository. Use a **dedicated Gmail account** that
  only receives payment emails, and revoke the App Password if you suspect
  exposure.
- Webhook URLs must be public `https://` (private/metadata hosts are
  rejected) and payloads are HMAC-signed.
- Row Level Security is enabled on every table; orders are reachable only
  server-side.

## Limitations

- **Not a payment gateway:** verification trusts mailbox contents, which is
  not cryptographic proof of payment.
- Depends on FamPay's “You received” email wording; a format change can
  break matching until updated.
- Email delay means confirmation takes seconds to 1–2 minutes.
- Buyers must pay the exact unique amount; rounded payments need manual UTR
  verification.
- Rate limiting is basic (per-instance); put a real gateway in front for
  high-volume production use.

For anything where serious money is at stake, confirm with your bank or a
payment gateway too.

## Disclaimer

Not affiliated with FamPay, Google, NPCI, or any bank/payment provider.
Names describe compatibility only. You are responsible for the terms of the
services you connect and the laws that apply to you. Provided as is; see
the licence.

## Author

Made by **[Spark](https://mespark.in)**

- Website: [mespark.in](https://mespark.in)
- GitHub: [@mespark](https://github.com/mespark)
- Instagram: [@mespark.py](https://instagram.com/mespark.py)
- Telegram: [@btwspark](https://t.me/btwspark)
- Email: contact@mespark.in

Questions or feature requests? Message on Telegram — that is the fastest way
to reach me.

## Licence

MIT — see [`LICENSE`](./LICENSE).
