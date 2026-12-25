-- Auto-verify payment orders (unique-amount QR + Gmail confirmation matching).
-- Run this ONCE in the Supabase SQL Editor of the existing project.
-- It only ADDS a table; existing tables and endpoints are untouched.

CREATE TABLE IF NOT EXISTS public.payment_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  api_key_id uuid NOT NULL REFERENCES public.api_keys(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  idempotency_key text,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'expired', 'failed')),
  upi_id text NOT NULL,
  payee_name text NOT NULL,
  base_amount_paise integer NOT NULL CHECK (base_amount_paise > 0),
  unique_amount_paise integer NOT NULL CHECK (unique_amount_paise > 0),
  note text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- Gmail credentials for background scanning. The app password is stored
  -- ONLY as AES-256-GCM ciphertext (see ORDER_CREDENTIAL_SECRET). It is null
  -- when the seller polls status with credentials in request headers instead.
  gmail_email text,
  gmail_app_password_encrypted text,
  webhook_url text,
  webhook_attempts integer NOT NULL DEFAULT 0,
  webhook_last_status integer,
  webhook_next_retry_at timestamptz,
  webhook_delivered_at timestamptz,
  sender_name text,
  utr text,
  txn_id text,
  matched_identifier text,
  failure_reason text,
  scan_count integer NOT NULL DEFAULT 0,
  last_scan_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  paid_at timestamptz
);

-- One idempotency key creates at most one order per API key.
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_orders_idempotency
  ON public.payment_orders (api_key_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- Race-safe unique-amount allocation: two PENDING orders for the same UPI ID
-- can never hold the same payable amount, even if created in the same instant.
-- This is what makes simultaneous same-price payments unambiguous.
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_orders_pending_amount
  ON public.payment_orders (upi_id, unique_amount_paise)
  WHERE status = 'pending';

-- One confirmation email / UTR can pay at most one order, ever.
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_orders_matched_identifier
  ON public.payment_orders (matched_identifier)
  WHERE matched_identifier IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_payment_orders_key_created
  ON public.payment_orders (api_key_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_orders_pending_expiry
  ON public.payment_orders (status, expires_at);
CREATE INDEX IF NOT EXISTS idx_payment_orders_webhook_retry
  ON public.payment_orders (webhook_next_retry_at)
  WHERE webhook_url IS NOT NULL AND webhook_delivered_at IS NULL;

GRANT ALL ON public.payment_orders TO service_role;
ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;
-- No policies for anon/authenticated: orders are reachable only through the
-- server-side API with an API key. Dashboard reads can be added later with an
-- owner policy if needed.
