import { createFileRoute } from "@tanstack/react-router";
import { getOrderStatus, jsonResponse, requireApiKey } from "@/lib/orders.server";

// GET /api/public/orders/:orderId — order status; triggers a Gmail scan when
// the order is pending (throttled server-side). Poll every 3-5 seconds.
// Gmail credentials: stored encrypted at creation, or sent per poll in
// x-gmail-email / x-gmail-app-password headers (never in the URL).
export const Route = createFileRoute("/api/public/orders/$orderId")({
  server: {
    handlers: {
      OPTIONS: async () => jsonResponse({ status: "success" }),
      GET: async ({ request, params }) => {
        const auth = await requireApiKey(request);
        if (!auth.ok) return auth.response;
        const origin = new URL(request.url).origin;
        return getOrderStatus(auth.auth, params.orderId, origin, {
          email: request.headers.get("x-gmail-email"),
          appPassword: request.headers.get("x-gmail-app-password"),
        });
      },
    },
  },
});
