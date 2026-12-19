import { test } from "node:test";
import assert from "node:assert/strict";
import { makeClient } from "../src/github.js";

const reply = (status, body = {}, headers = {}) => ({
  ok: status < 400,
  status,
  headers: { get: (k) => headers[k.toLowerCase()] ?? null },
  json: async () => body,
});

test("retries a 403 and then succeeds", async () => {
  const answers = [reply(403), reply(403), reply(200, { ok: 1 })];
  let calls = 0;
  const c = makeClient({ fetchImpl: async () => answers[calls++], sleep: async () => {} });
  assert.deepEqual(await c.get("/x"), { ok: 1 });
  assert.equal(calls, 3);
});

test("gives up after 5 attempts with a clear message", async () => {
  let calls = 0;
  const c = makeClient({ fetchImpl: async () => (calls++, reply(403)), sleep: async () => {} });
  await assert.rejects(c.get("/x"), /GitHub 403 for \/x/);
  assert.equal(calls, 5);
});

test("does not retry a 404", async () => {
  let calls = 0;
  const c = makeClient({ fetchImpl: async () => (calls++, reply(404)), sleep: async () => {} });
  await assert.rejects(c.get("/x"), /GitHub 404/);
  assert.equal(calls, 1);
});

test("a real rate limit is reported at once, not retried", async () => {
  let calls = 0;
  const limited = reply(403, {}, { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1797662246" });
  const c = makeClient({ fetchImpl: async () => (calls++, limited), sleep: async () => {} });
  await assert.rejects(c.get("/x"), /rate limit reached/);
  assert.equal(calls, 1);
});
