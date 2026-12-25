<div align="center">

# fusioniuApi

**UPI payments with auto-verification — buyer pays, payment confirms itself.**

[![Live](https://img.shields.io/badge/Live-fusioniuapi.mespark.in-6366f1?style=for-the-badge)](https://fusioniuapi.mespark.in)
[![License: MIT](https://img.shields.io/badge/License-MIT-8b5cf6?style=for-the-badge)](./LICENSE)
[![Made by](https://img.shields.io/badge/Made%20by-Spark-ff69b4?style=for-the-badge)](https://mespark.in)

</div>

---

## What it does

Small sellers and bot developers can accept UPI payments **without a payment
gateway and without asking the buyer for a UTR or screenshot**:

1. Your server creates a payment order for your price, e.g. ₹100.
2. The API returns a QR for a **unique amount** — ₹100.01, ₹100.02, … The
   extra paise identify this exact order, so two buyers paying the same price
   at the same time can never be mixed up.
3. The buyer pays the exact amount shown in the QR and sends nothing back.
4. The API watches the seller's Gmail for the FamPay "You received" email with
   that exact amount and marks the order `paid`. Poll the status, use
   `waitForPayment()` from the library, or receive a signed webhook.
5. The QR expires (10 minutes by default). Late payments are reported as
   `expired` with `late_payment_detected`, never silently accepted.

> **Important.** This is not a payment gateway. Verification trusts the
> confirmation email in the seller's Gmail inbox and can take seconds to
> 1–2 minutes. Read [Limitations](#limitations) before using it for real money.

## Quick start (JavaScript library)

```bash
npm install fusioniuapi
```

```js
import { FusioniuClient } from "fusioniuapi";

const payments = new FusioniuClient({
  apiKey: process.env.FUSIONIU_API_KEY,          // free key from the dashboard
  gmailEmail: process.env.SELLER_GMAIL,          // inbox receiving FamPay emails
  gmailAppPassword: process.env.SELLER_GMAIL_APP_PASSWORD, // server only!
});

const order = await payments.createOrder({
  amount: 100,
  upiId: "yourname@fam",
  payeeName: "My Store",
  idempotencyKey: "cart-42",                     // safe retries
});

// Show order.qr_image. Buyer pays order.payable_amount exactly (e.g. ₹100.01).

const final = await payments.waitForPayment(order.id);
if (final.status === "paid") {
  console.log("Paid by", final.sender_name, "UTR", final.utr);
}
```

Works the same in a Telegram/WhatsApp bot — see
[`library/examples/`](./library/examples) and the
[library README](./library/README.md).

## API reference

Every call needs a free API key (sign up at
[fusioniuapi.mespark.in](https://fusioniuapi.mespark.in), create a key in the
dashboard). There is no unauthenticated API access.

### Create auto-verify order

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

Response `201`: order `id`, `payable_amount` (unique), `qr_image` (base64
PNG), `upi_uri`, `expires_at`, `status_url`, and `webhook_secret` when a
webhook URL was given.

**Gmail credentials** can be supplied two ways:

- **Stored (for webhooks):** send them at order creation. The App Password is
  stored AES-256-GCM encrypted (`ORDER_CREDENTIAL_SECRET`) and used by the
  background sweep so webhooks fire without anyone polling.
- **Per poll (nothing stored):** omit them at creation and send
  `x-gmail-email` / `x-gmail-app-password` headers on status checks.

Secrets always travel in headers or the request body — never in the URL.

### Order status

```
GET /api/public/orders/ORDER_ID
Authorization: Bearer YOUR_API_KEY
```

Status is `pending` / `paid` / `expired` / `failed`. A pending check triggers
a throttled Gmail scan. Poll every 3–5 seconds. Paid orders include
`sender_name`, `utr`, `txn_id` and `paid_at`.

### Webhooks

With `webhookUrl` set, `order.paid` / `order.expired` events are POSTed as
JSON with an `x-fusioniu-signature: t=<unix>,v1=<hmac>` header
(HMAC-SHA256 over `timestamp.body`, key = the order's `webhook_secret`).
Verify with `verifyWebhookSignature()` from the library. Deliveries retry
with backoff (1m, 5m, 30m, 2h, 12h) and can repeat — make your handler
idempotent and treat the status endpoint as the source of truth.

Background scanning/webhook retries run through
`POST /api/public/orders-sweep` with `Authorization: Bearer $CRON_SECRET`;
call it every minute from any cron service.

### Legacy endpoints (still supported)

```
GET /api/public/genqr?key=KEY&upi=yourname@fam&amount=10&name=My%20Store
GET /api/public/check?key=KEY&mail=you@gmail.com&apppass=APP_PASSWORD&utr=UTR&amount=10
```

`genqr` makes a plain fixed-amount QR. `check` verifies manually by UTR or
FamPay txn ID — the backup path when a buyer paid the rounded amount or paid
after the QR expired. One UTR/txn/email can verify only once across **both**
systems. Note the legacy `check` takes the App Password in the query string,
which can land in logs; prefer orders, and use a dedicated Gmail inbox.

### Edge cases

| Case | Behaviour |
|---|---|
| Two buyers, same price, same second | Different unique amounts; no mix-up (DB-enforced) |
| 99 pending orders at the same price/UPI | `409 amount_pool_exhausted`; retry after one expires |
| Buyer pays rounded amount | Not auto-verified; settle via manual `check` with their UTR |
| Payment after expiry | `expired` + `late_payment_detected`; payment not consumed |
| Same payment email twice | One email/UTR pays one order, ever (unique DB constraint) |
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

## Tech stack

TanStack Start + React 19, Supabase (Postgres, Auth, RLS), `imapflow`
(Gmail IMAP), `qrcode`, Tailwind CSS v4, Nitro on Vercel.

## Self-hosting

```bash
git clone https://github.com/mespark/fusioniuapi.git
cd fusioniuapi
bun install
cp .env.example .env   # fill in values
bun run dev
```

Database: on a fresh Supabase project run `supabase/setup.sql` (replace the
admin email first), then run every file in `supabase/migrations/` that is
newer than your schema — currently
`20261225120000_payment_orders.sql` adds auto-verify orders to existing
projects. Set `ORDER_CREDENTIAL_SECRET` and `CRON_SECRET` in production, and
schedule the sweep endpoint every minute.

## Security notes

- API keys can be disabled per user; blocked accounts are rejected.
- Stored Gmail App Passwords are AES-256-GCM encrypted at rest; the manual
  legacy endpoint never stores them. Use a dedicated Gmail account that only
  receives payment emails, and revoke the App Password if you suspect exposure.
- Webhook URLs must be public `https://` (private/metadata hosts are rejected)
  and payloads are HMAC-signed.
- RLS is enabled on every table; orders are reachable only server-side.

## Limitations

- Not a payment gateway: verification trusts mailbox contents, which is not
  cryptographic proof of payment.
- Depends on FamPay's "You received" email wording; a format change can break
  matching until updated.
- Email delay means confirmation takes seconds to 1–2 minutes.
- Buyers must pay the exact unique amount; rounded payments need manual UTR
  verification.
- Rate limiting is basic (per-instance); put a real gateway in front for
  high-volume production use.

For anything where money is at stake, confirm with your bank or gateway too.

## Disclaimer

Not affiliated with FamPay, Google, NPCI, or any bank/payment provider. Names
describe compatibility only. You are responsible for the terms of the services
you connect and the laws that apply to you. Provided as is; see the license.

## Author

Built by **[Spark](https://mespark.in)** ([@mespark](https://github.com/mespark)).
Questions: contact@mespark.in · Telegram [@btwspark](https://t.me/btwspark)

## License

MIT — see [`LICENSE`](./LICENSE).
