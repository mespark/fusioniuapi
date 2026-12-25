import { test } from "node:test";
import assert from "node:assert/strict";
import {
  amountToPaise,
  decideEmailMatch,
  isExpired,
  isValidWebhookUrl,
  parsePaymentEmail,
  uniqueAmountCandidates,
} from "../src/lib/order-logic.ts";

test("amountToPaise handles rupees, paise and rejects junk", () => {
  assert.equal(amountToPaise(100), 10000);
  assert.equal(amountToPaise("100.01"), 10001);
  assert.equal(amountToPaise("0.5"), 50);
  assert.equal(amountToPaise("10.999"), null);
  assert.equal(amountToPaise(-5), null);
  assert.equal(amountToPaise("abc"), null);
});

test("unique amount candidates are 99 distinct amounts above base", () => {
  const candidates = uniqueAmountCandidates(10000, () => 0);
  assert.equal(candidates.length, 99);
  assert.equal(new Set(candidates).size, 99);
  assert.ok(candidates.every((c) => c > 10000 && c <= 10099));
});

test("two same-price orders never need the same payable amount first", () => {
  // Random start spreads allocations; the DB unique index is the hard guarantee.
  const a = uniqueAmountCandidates(10000, () => 0.01)[0];
  const b = uniqueAmountCandidates(10000, () => 0.5)[0];
  assert.notEqual(a, b);
});

test("parsePaymentEmail reads subject amount, sender, UTR and txn id", () => {
  const parsed = parsePaymentEmail(
    "You received ₹100.01 from Rahul Sharma",
    "Message-ID: <abc@mail>\nYou received ₹100.01 from Rahul Sharma. UTR 301268197755 Txn FMPIB5255631361. Balance ₹5,000.00",
  );
  assert.equal(parsed.amountPaise, 10001);
  assert.equal(parsed.senderName, "Rahul Sharma");
  assert.equal(parsed.utr, "301268197755");
  assert.equal(parsed.txnId, "FMPIB5255631361");
  assert.equal(parsed.messageId, "abc@mail");
});

test("parsePaymentEmail does not mistake wallet balance for the payment", () => {
  const parsed = parsePaymentEmail("", "You received Rs. 250.02. Your balance is Rs. 9,999.00");
  assert.equal(parsed.amountPaise, 25002);
});

const base = {
  orderCreatedAtMs: 1_000_000,
  orderExpiresAtMs: 1_600_000,
  uniqueAmountPaise: 10001,
};

test("exact amount inside the window matches", () => {
  assert.deepEqual(decideEmailMatch({ ...base, emailDateMs: 1_200_000, emailAmountPaise: 10001 }), { match: true });
});

test("rounded amount does not match (buyer must pay exact paise)", () => {
  assert.equal(
    decideEmailMatch({ ...base, emailDateMs: 1_200_000, emailAmountPaise: 10000 }).reason,
    "amount_mismatch",
  );
});

test("payment email from before the order does not match", () => {
  assert.equal(
    decideEmailMatch({ ...base, emailDateMs: 100_000, emailAmountPaise: 10001 }).reason,
    "before_order",
  );
});

test("late payment after expiry plus grace is flagged, not matched", () => {
  assert.equal(
    decideEmailMatch({ ...base, emailDateMs: 1_600_000 + 10 * 60 * 1000, emailAmountPaise: 10001 }).reason,
    "late_payment",
  );
  // Within the 2-minute email-delay grace it still matches.
  assert.deepEqual(
    decideEmailMatch({ ...base, emailDateMs: 1_600_000 + 60 * 1000, emailAmountPaise: 10001 }),
    { match: true },
  );
});

test("expiry respects the grace window", () => {
  assert.equal(isExpired(1_600_000, 1_600_000 + 60 * 1000), false);
  assert.equal(isExpired(1_600_000, 1_600_000 + 3 * 60 * 1000), true);
});

test("webhook URL validation blocks private and non-https targets", () => {
  assert.equal(isValidWebhookUrl("https://shop.example.com/webhook"), true);
  assert.equal(isValidWebhookUrl("http://shop.example.com/webhook"), false);
  assert.equal(isValidWebhookUrl("https://169.254.169.254/latest/meta-data"), false);
  assert.equal(isValidWebhookUrl("https://localhost:3000/hook"), false);
  assert.equal(isValidWebhookUrl("https://192.168.1.10/hook"), false);
  assert.equal(isValidWebhookUrl("not a url"), false);
});
