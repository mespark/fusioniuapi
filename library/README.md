# fusioniuapi

JavaScript client for [fusioniuApi](https://fusioniuapi.mespark.in) — accept UPI
payments with **auto-verification**. The buyer scans a QR, pays, and sends
nothing back. No UTR copying, no screenshot checking.

Made by [Spark](https://mespark.in) · MIT · Zero dependencies · Node 18+

## How auto-verify works

1. Your server creates an order for, say, ₹100.
2. The API returns a QR for a **unique amount** — ₹100.01, ₹100.02, and so on.
   The extra paise identify this exact order, so two buyers paying the same
   price at the same time can never be mixed up.
3. The buyer pays the exact amount shown in the QR.
4. The API watches the seller's Gmail for the FamPay "You received" email with
   that exact amount and marks the order `paid`. Your code either polls with
   `waitForPayment()` or receives a signed webhook.

The QR expires (10 minutes by default). A payment that arrives after expiry
is reported as `expired` with `late_payment_detected`, never silently accepted.

## Install

> **Coming to npm soon.** This package is not published on npm yet, so
> `npm install fusioniuapi` does not work today. Until it is published, use
> this folder directly from the
> [fusioniuapi repository](https://github.com/mespark/fusioniuapi):

```bash
git clone https://github.com/mespark/fusioniuapi.git
cd your-project
npm install ../fusioniuapi/library
```

The import name stays `fusioniuapi`, so no code changes will be needed when
the npm package goes live.

You also need a free API key from [fusioniuapi.mespark.in](https://fusioniuapi.mespark.in)
(sign up, then create a key in the dashboard), and a Gmail
[App Password](https://myaccount.google.com/apppasswords) for the inbox that
receives FamPay payment emails.

## Quick start — website / server

```js
import { FusioniuClient } from "fusioniuapi";

const payments = new FusioniuClient({
  apiKey: process.env.FUSIONIU_API_KEY,
  gmailEmail: process.env.SELLER_GMAIL,
  gmailAppPassword: process.env.SELLER_GMAIL_APP_PASSWORD, // server only!
});

// Buyer clicked "Pay ₹100"
const order = await payments.createOrder({
  amount: 100,
  upiId: "yourname@fam",
  payeeName: "My Store",
  idempotencyKey: `cart-${cartId}`, // safe retries, no duplicate orders
});

// Show order.qr_image to the buyer and tell them to pay order.payable_amount
// exactly (for example ₹100.01 — do not round it).

const final = await payments.waitForPayment(order.id, {
  onStatus: (o) => console.log("status:", o.status),
});

if (final.status === "paid") {
  console.log("Paid by", final.sender_name, "UTR", final.utr);
  // deliver the product
} else {
  console.log("Not paid:", final.status, final.failure_reason);
}
```

## Quick start — Telegram bot

```js
import { FusioniuClient } from "fusioniuapi";

const payments = new FusioniuClient({
  apiKey: process.env.FUSIONIU_API_KEY,
  gmailEmail: process.env.SELLER_GMAIL,
  gmailAppPassword: process.env.SELLER_GMAIL_APP_PASSWORD,
});

bot.command("buy", async (ctx) => {
  const order = await payments.createOrder({
    amount: 199,
    upiId: "yourname@fam",
    payeeName: "My Bot Store",
    metadata: { telegram_user_id: ctx.from.id },
  });

  await ctx.replyWithPhoto(
    { source: Buffer.from(order.qr_image.split(",")[1], "base64") },
    { caption: `Pay exactly ₹${order.payable_amount_text} within 10 minutes. Do not round the amount.` },
  );

  const final = await payments.waitForPayment(order.id);
  if (final.status === "paid") {
    await ctx.reply("Payment confirmed. Here is your product...");
  } else {
    await ctx.reply("Payment not received. The QR has expired, use /buy to try again.");
  }
});
```

## Webhooks (no polling)

Pass `webhookUrl` when creating the order. When the order is paid or expires,
the API POSTs JSON to your URL with an `x-fusioniu-signature` header. Failed
deliveries are retried with backoff. Always verify the signature, and treat
the order status endpoint as the source of truth.

```js
import { verifyWebhookSignature } from "fusioniuapi";

app.post("/webhook", express.raw({ type: "application/json" }), async (req, res) => {
  const ok = await verifyWebhookSignature(
    process.env.WEBHOOK_SECRET, // webhook_secret returned by createOrder
    req.body.toString("utf8"),
    req.headers["x-fusioniu-signature"],
  );
  if (!ok) return res.status(400).send("bad signature");
  const { event, order } = JSON.parse(req.body.toString("utf8"));
  if (event === "order.paid") {
    // deliver product for order.id — make this idempotent, webhooks can repeat
  }
  res.send("ok");
});
```

For webhooks to fire while nobody is polling, the order must store Gmail
credentials (the default when the client is configured with them; they are
stored AES-256-GCM encrypted on the server) and the server's sweep endpoint
must run on a schedule. If you poll with `waitForPayment()` yourself, neither
is required.

## API

| Function | What it does |
|---|---|
| `createOrder({ amount, upiId, payeeName, ... })` | Create an auto-verify order, returns QR + unique payable amount |
| `getOrderStatus(orderId)` | Current status; triggers a Gmail scan when pending |
| `waitForPayment(orderId, { onStatus, timeoutMs })` | Poll until paid/expired |
| `generateQR({ upiId, amount, name })` | Plain fixed-amount QR (legacy) |
| `verifyPayment({ utr \| txnId, amount })` | Manual backup check by UTR/txn ID (legacy) |
| `verifyWebhookSignature(secret, rawBody, header)` | Check a webhook is genuine |

Errors throw `FusioniuError` with `.status`, `.code` and `.details`.
`waitForPayment` throws `PaymentTimeoutError` (with `.order`) on timeout.

## Edge cases, handled

- **Two buyers, same price, same second** — different unique amounts, no mix-up.
- **Buyer pays the rounded amount** (₹100 instead of ₹100.01) — not auto-verified;
  settle it with `verifyPayment()` using their UTR.
- **Late payment** — order expires; the status reports `late_payment_detected`
  so you can refund or deliver manually. The payment is not consumed.
- **Duplicate payment** — one confirmation email can pay one order, ever,
  enforced in the database and shared with the manual check.
- **Retries** — send an `idempotencyKey`; the same key returns the same order.
- **Gmail login fails** — status stays `pending` with
  `scan_error: "gmail_auth_failed"` instead of wrongly expiring as unpaid
  before its time.

## Honest limits

- This is **not a payment gateway**. Verification trusts the confirmation
  email in the seller's Gmail inbox.
- Email can take seconds to 1–2 minutes to arrive, so confirmation is fast,
  not instant. Show "checking payment..." in your UI.
- If FamPay changes its email format, matching can break until updated.
- Keep the Gmail App Password on your server. Never put it in browser code,
  a mobile app, or a public repo. Use a dedicated Gmail account that only
  receives payment emails.

## License

MIT — see [LICENSE](./LICENSE). Built by [Spark](https://mespark.in).
