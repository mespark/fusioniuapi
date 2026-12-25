import { createFileRoute } from "@tanstack/react-router";
import { errorResponse, jsonResponse, sweepOrders } from "@/lib/orders.server";
import { timingSafeEqualText } from "@/lib/order-logic";

// POST /api/public/orders-sweep — background pass for orders that stored
// encrypted Gmail credentials: scans pending orders, expires old ones and
// retries due webhooks. Call it every minute from any cron service with
// Authorization: Bearer $CRON_SECRET. Sellers who poll status themselves do
// not need this.
export const Route = createFileRoute("/api/public/orders-sweep")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env.CRON_SECRET;
        if (!secret) return errorResponse(503, "sweep_not_configured", "CRON_SECRET is not set on the server");
        const auth = request.headers.get("authorization") ?? "";
        const token = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
        if (!timingSafeEqualText(token, secret)) {
          return errorResponse(401, "unauthorized", "Invalid cron secret");
        }
        const result = await sweepOrders(20);
        return jsonResponse({ status: "success", data: result, dev: "@btwspark" });
      },
    },
  },
});
