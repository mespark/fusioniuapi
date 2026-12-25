export type OrderStatus = "pending" | "paid" | "expired" | "failed";

export interface PaymentOrder {
  id: string;
  status: OrderStatus;
  upi_id: string;
  payee_name: string;
  /** Price you set, in INR. */
  amount: number;
  /** Exact amount the buyer must pay (base + identifying paise), in INR. */
  payable_amount: number;
  payable_amount_text: string;
  note: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  expires_at: string;
  paid_at: string | null;
  sender_name: string | null;
  utr: string | null;
  txn_id: string | null;
  failure_reason: string | null;
  status_url: string;
  qr_image?: string;
  upi_uri?: string;
  webhook_secret?: string | null;
  instructions?: string;
  scan_error?: string;
  late_payment_detected?: boolean;
  poll_after_seconds?: number | null;
}

export interface CreateOrderInput {
  amount: number;
  upiId: string;
  payeeName: string;
  note?: string;
  metadata?: Record<string, unknown>;
  webhookUrl?: string;
  expiresInSeconds?: number;
  idempotencyKey?: string;
  storeGmailCredentials?: boolean;
}

export interface ClientOptions {
  apiKey: string;
  baseUrl?: string;
  gmailEmail?: string;
  gmailAppPassword?: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
}

export interface WaitOptions {
  timeoutMs?: number;
  pollIntervalMs?: number;
  onStatus?: (order: PaymentOrder) => void;
}

export declare class FusioniuError extends Error {
  status: number | null;
  code: string | null;
  details: string | null;
  body: unknown;
  constructor(
    message: string,
    options?: { status?: number | null; code?: string | null; details?: string | null; body?: unknown },
  );
}

export declare class PaymentTimeoutError extends FusioniuError {
  order: PaymentOrder | null;
}

export declare class FusioniuClient {
  constructor(options: ClientOptions);
  createOrder(input: CreateOrderInput): Promise<PaymentOrder>;
  getOrderStatus(orderId: string): Promise<PaymentOrder>;
  waitForPayment(orderId: string, options?: WaitOptions): Promise<PaymentOrder>;
  generateQR(input: { upiId: string; amount: number; name: string }): Promise<{
    qr_image: string;
    upi_uri: string;
    upi_id: string;
    amount: string;
    name: string;
  }>;
  verifyPayment(input: { utr?: string; txnId?: string; amount: number }): Promise<{
    transaction_id: string | null;
    amount: number;
    utr: string | null;
    sender_name: string | null;
    payment_time_ist: string;
    verified: boolean;
  }>;
}

export declare function createClient(options: ClientOptions): FusioniuClient;

export declare function verifyWebhookSignature(
  secret: string,
  rawBody: string,
  signatureHeader: string,
  toleranceSeconds?: number,
): Promise<boolean>;

export default FusioniuClient;
