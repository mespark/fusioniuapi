import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { FusioniuClient, FusioniuError, PaymentTimeoutError, verifyWebhookSignature } from "../src/index.js";

function mockFetch(handler) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    const { status = 200, body } = handler(url, init, calls.length);
    return { ok: status < 300, status, json: async () => body };
  };
  return { fetchImpl, calls };
}

test("createOrder sends bearer auth, idempotency key and stored credentials", async () => {
  const { fetchImpl, calls } = mockFetch(() => ({
    status: 201,
    body: { status: "success", data: { id: "ord_1", status: "pending", payable_amount: 100.01 } },
  }));
  const client = new FusioniuClient({
    apiKey: "fk_test",
    gmailEmail: "seller@gmail.com",
    gmailAppPassword: "abcd efgh ijkl mnop",
    fetch: fetchImpl,
  });
  const order = await client.createOrder({
    amount: 100,
    upiId: "seller@fam",
    payeeName: "My Store",
    idempotencyKey: "cart-42",
  });
  assert.equal(order.payable_amount, 100.01);
  assert.equal(calls[0].init.headers.authorization, "Bearer fk_test");
  assert.equal(calls[0].init.headers["idempotency-key"], "cart-42");
  const sent = JSON.parse(calls[0].init.body);
  assert.equal(sent.gmailEmail, "seller@gmail.com");
  assert.ok(!calls[0].url.includes("abcd"), "app password must never be in the URL");
});

test("createOrder can skip storing Gmail credentials", async () => {
  const { fetchImpl, calls } = mockFetch(() => ({
    status: 201,
    body: { status: "success", data: { id: "ord_2", status: "pending" } },
  }));
  const client = new FusioniuClient({
    apiKey: "fk_test",
    gmailEmail: "seller@gmail.com",
    gmailAppPassword: "secret",
    fetch: fetchImpl,
  });
  await client.createOrder({ amount: 10, upiId: "s@fam", payeeName: "S", storeGmailCredentials: false });
  const sent = JSON.parse(calls[0].init.body);
  assert.equal(sent.gmailAppPassword, undefined);
});

test("API errors become FusioniuError with code and status", async () => {
  const { fetchImpl } = mockFetch(() => ({
    status: 409,
    body: { status: "error", code: "amount_pool_exhausted", message: "All unique amounts in use" },
  }));
  const client = new FusioniuClient({ apiKey: "fk_test", fetch: fetchImpl });
  await assert.rejects(
    () => client.createOrder({ amount: 100, upiId: "s@fam", payeeName: "S" }),
    (err) => err instanceof FusioniuError && err.status === 409 && err.code === "amount_pool_exhausted",
  );
});

test("waitForPayment polls until paid and reports every status", async () => {
  const statuses = ["pending", "pending", "paid"];
  const { fetchImpl } = mockFetch((url, init, n) => ({
    body: { status: "success", data: { id: "ord_3", status: statuses[Math.min(n - 1, 2)] } },
  }));
  const client = new FusioniuClient({ apiKey: "fk_test", fetch: fetchImpl });
  const seen = [];
  const order = await client.waitForPayment("ord_3", {
    pollIntervalMs: 2000,
    timeoutMs: 30000,
    onStatus: (o) => seen.push(o.status),
  });
  assert.equal(order.status, "paid");
  assert.deepEqual(seen, ["pending", "pending", "paid"]);
});

test("waitForPayment times out with the last known order", async () => {
  const { fetchImpl } = mockFetch(() => ({
    body: { status: "success", data: { id: "ord_4", status: "pending" } },
  }));
  const client = new FusioniuClient({ apiKey: "fk_test", fetch: fetchImpl });
  await assert.rejects(
    () => client.waitForPayment("ord_4", { pollIntervalMs: 2000, timeoutMs: 10 }),
    (err) => err instanceof PaymentTimeoutError,
  );
});

test("verifyWebhookSignature accepts a valid signature and rejects tampering", async () => {
  const secret = "whsec_test";
  const body = JSON.stringify({ event: "order.paid", order: { id: "ord_5" } });
  const t = Math.floor(Date.now() / 1000);
  const sig = createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
  assert.equal(await verifyWebhookSignature(secret, body, `t=${t},v1=${sig}`), true);
  assert.equal(await verifyWebhookSignature(secret, body + "x", `t=${t},v1=${sig}`), false);
  assert.equal(await verifyWebhookSignature("whsec_wrong", body, `t=${t},v1=${sig}`), false);
  const old = t - 3600;
  const oldSig = createHmac("sha256", secret).update(`${old}.${body}`).digest("hex");
  assert.equal(await verifyWebhookSignature(secret, body, `t=${old},v1=${oldSig}`), false);
});
