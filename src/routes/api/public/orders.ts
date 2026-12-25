import { createFileRoute } from "@tanstack/react-router";
import { createOrder, errorResponse, jsonResponse, requireApiKey } from "@/lib/orders.server";

// POST /api/public/orders — create an auto-verify payment order.
// Auth: Authorization: Bearer YOUR_API_KEY (or x-api-key header).
// Body: { amount, upiId, payeeName, note?, metadata?, webhookUrl?,
//         expiresInSeconds?, gmailEmail?, gmailAppPassword? }
// Idempotency-Key header makes retries safe.
export const Route = createFileRoute("/api/public/orders")({
  server: {
    handlers: {
      OPTIONS: async () => jsonResponse({ status: "success" }),
      POST: async ({ request }) => {
        const auth = await requireApiKey(request);
        if (!auth.ok) return auth.response;

        let body: any;
        try {
          body = await request.json();
        } catch {
          return errorResponse(400, "invalid_json", "Request body must be JSON");
        }
        const origin = new URL(request.url).origin;
        return createOrder(
          auth.auth,
          {
            amount: body?.amount,
            upiId: body?.upiId ?? body?.upi_id,
            payeeName: body?.payeeName ?? body?.payee_name ?? body?.name,
            note: body?.note,
            metadata: body?.metadata,
            webhookUrl: body?.webhookUrl ?? body?.webhook_url,
            expiresInSeconds: body?.expiresInSeconds ?? body?.expires_in_seconds,
            gmailEmail: body?.gmailEmail ?? body?.gmail_email,
            gmailAppPassword: body?.gmailAppPassword ?? body?.gmail_app_password,
            idempotencyKey: request.headers.get("idempotency-key"),
          },
          origin,
        );
      },
    },
  },
});
