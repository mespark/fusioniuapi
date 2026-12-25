// Website checkout example (Express-style). Run on your server only.
import { FusioniuClient, verifyWebhookSignature } from "fusioniuapi";

const payments = new FusioniuClient({
  apiKey: process.env.FUSIONIU_API_KEY,
  gmailEmail: process.env.SELLER_GMAIL,
  gmailAppPassword: process.env.SELLER_GMAIL_APP_PASSWORD,
});

// POST /checkout  { cartId, amount }
export async function checkout(req, res) {
  const order = await payments.createOrder({
    amount: req.body.amount,
    upiId: process.env.SELLER_UPI_ID,
    payeeName: "My Store",
    webhookUrl: "https://your-site.example.com/fusioniu-webhook",
    idempotencyKey: `cart-${req.body.cartId}`,
    metadata: { cart_id: req.body.cartId },
  });
  // Save order.id + order.webhook_secret with the cart, then show the QR.
  res.json({
    orderId: order.id,
    qrImage: order.qr_image,
    payableAmount: order.payable_amount_text,
    expiresAt: order.expires_at,
  });
}

// GET /checkout/status/:orderId  (browser polls this; your server polls the API)
export async function checkoutStatus(req, res) {
  const order = await payments.getOrderStatus(req.params.orderId);
  res.json({ status: order.status, failureReason: order.failure_reason });
}

// POST /fusioniu-webhook  (raw body needed for signature check)
export async function webhook(req, res) {
  const raw = req.body.toString("utf8");
  const ok = await verifyWebhookSignature(
    process.env.FUSIONIU_WEBHOOK_SECRET,
    raw,
    req.headers["x-fusioniu-signature"],
  );
  if (!ok) return res.status(400).send("bad signature");
  const { event, order } = JSON.parse(raw);
  if (event === "order.paid") {
    // Deliver the product for order.id. Make this idempotent:
    // webhooks are retried and can arrive more than once.
  }
  res.send("ok");
}
