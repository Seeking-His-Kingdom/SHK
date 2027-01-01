import assert from "node:assert/strict";
import test from "node:test";
import { recentReads } from "../../app/shared/scripture/recent-reads.ts";

test("recent reads keep hot chapters and bound a long session", async () => {
  const read = recentReads(3);
  let loads = 0;
  const get = key => read(key, async () => ++loads);
  const first = await get(1);
  for (let n = 2; n <= 1189; n++) {
    await get(n);
    assert.equal(await get(1), first);
  }
  assert.equal(loads, 1189);
  assert.equal(await get(1188), 1188);
  assert.equal(await get(2), 1190);
});

test("slow requests are shared, rejected and unsuccessful loads are retryable", async () => {
  const read = recentReads(1, result => result.ok);
  const deferred = Promise.withResolvers();
  const first = read("slow", () => deferred.promise);
  const ok = async () => ({ ok: true });
  await read("other", ok);
  assert.equal(read("slow", ok), first);
  deferred.resolve({ ok: false });
  assert.equal((await first).ok, false);
  await assert.rejects(read("slow", async () => { throw new Error("unavailable"); }), /unavailable/);
  assert.equal((await read("slow", ok)).ok, true);
  assert.equal((await read("slow", async () => assert.fail())).ok, true);
});
