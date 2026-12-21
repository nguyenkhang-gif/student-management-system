import assert from "node:assert/strict";
import { test } from "node:test";
import { createSharedRefresh } from "./shared-refresh.ts";

test("concurrent calls with the same token make one API call", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const refresh = t.mock.fn(async (token: string) => ({ ok: true, token }));
  const shared = createSharedRefresh(refresh);

  const [first, second] = await Promise.all([shared("a"), shared("a")]);

  assert.equal(refresh.mock.callCount(), 1);
  assert.equal(first, second);
});

test("different tokens do not share a result", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const refresh = t.mock.fn(async (token: string) => ({ ok: true, token }));
  const shared = createSharedRefresh(refresh);

  const [a, b] = await Promise.all([shared("a"), shared("b")]);

  assert.equal(a.token, "a");
  assert.equal(b.token, "b");
});

test("a success is kept for 10 seconds, then removed", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const refresh = t.mock.fn(async () => ({ ok: true }));
  const shared = createSharedRefresh(refresh);

  await shared("a");
  t.mock.timers.tick(9_999);
  await shared("a");
  assert.equal(refresh.mock.callCount(), 1);

  t.mock.timers.tick(1);
  await shared("a");
  assert.equal(refresh.mock.callCount(), 2);
});

test("a failed result is not kept", async (t) => {
  const refresh = t.mock.fn(async () => ({ ok: false }));
  const shared = createSharedRefresh(refresh);

  await shared("a");
  await shared("a");

  assert.equal(refresh.mock.callCount(), 2);
});

test("a thrown error is not kept", async (t) => {
  const refresh = t.mock.fn(async (): Promise<{ ok: boolean }> => {
    throw new Error("boom");
  });
  const shared = createSharedRefresh(refresh);

  await assert.rejects(shared("a"));
  await assert.rejects(shared("a"));

  assert.equal(refresh.mock.callCount(), 2);
});
