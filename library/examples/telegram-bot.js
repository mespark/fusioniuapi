// Telegram bot example (telegraf-style). Run on your server only.
import { FusioniuClient } from "fusioniuapi";

const payments = new FusioniuClient({
  apiKey: process.env.FUSIONIU_API_KEY,
  gmailEmail: process.env.SELLER_GMAIL,
  gmailAppPassword: process.env.SELLER_GMAIL_APP_PASSWORD,
});

export function registerBuyCommand(bot) {
  bot.command("buy", async (ctx) => {
    const order = await payments.createOrder({
      amount: 199,
      upiId: process.env.SELLER_UPI_ID, // e.g. yourname@fam
      payeeName: "My Bot Store",
      metadata: { telegram_user_id: ctx.from.id },
      idempotencyKey: `tg-${ctx.from.id}-${Date.now()}`,
    });

    await ctx.replyWithPhoto(
      { source: Buffer.from(order.qr_image.split(",")[1], "base64") },
      {
        caption:
          `Pay exactly ₹${order.payable_amount_text} within 10 minutes.\n` +
          "Do not round the amount — the paise identify your order.",
      },
    );

    const final = await payments.waitForPayment(order.id);
    if (final.status === "paid") {
      await ctx.reply("Payment confirmed. Here is your product...");
    } else {
      await ctx.reply("Payment not received. QR expired — use /buy to try again.");
    }
  });
}
