import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { URL } from "node:url";
import { setImmediate } from "node:timers";
import { celebration, makePlayer } from "./kidsAudio.ts";
import { boardsPerGame } from "./children.ts";

function session(decode = async name => name) {
  const heard = [], errors = [];
  const context = {
    state: "running",
    createGain() { return { gain: {}, connect() {} }; },
    createBufferSource() {
      return {
        connect() {},
        start() { heard.push(this); },
        stop() { this.stopped = true; },
      };
    },
    async close() { this.state = "closed"; },
  };
  const player = makePlayer(context, decode, () => errors.push("failed"));
  return { player, heard, errors, context };
}

test("only the last round gets the universal finish", () => {
  assert.deepEqual(Array.from({ length: boardsPerGame }, (_, i) =>
    celebration(i === boardsPerGame - 1)), ["round", "round", "finish"]);
});

test("a new choice cuts off previous feedback and caches decoded clips", async () => {
  const loaded = [];
  const { player, heard } = session(async name => { loaded.push(name); return name; });
  await player.play("pop");
  await player.play("retry");
  await player.play("pop");
  assert.deepEqual(loaded, ["pop", "retry"]);
  assert.deepEqual(heard.map(x => x.buffer), ["pop", "retry", "pop"]);
  assert.ok(heard[0].stopped && heard[1].stopped);
  player.stop();
  assert.ok(heard[2].stopped);
});

test("leaving or muting cancels pending decoding and an instrument's queued celebration", async () => {
  const pending = Promise.withResolvers();
  const { player, heard, errors, context } = session(() => pending.promise);
  const late = player.play("finish");
  player.stop();
  pending.resolve("finish");
  await late;
  assert.equal(heard.length, 0);
  await player.play(() => "Bell", "finish");
  const callback = heard[0].onended;
  player.close();
  callback();
  await Promise.resolve();
  assert.equal(context.state, "closed");
  assert.equal(heard.length, 1);
  assert.deepEqual(errors, []);
});

test("Joyful Noise lets the last instrument finish before playing the next cue once", async () => {
  const { player, heard } = session();
  await player.play(() => "Drum", "round");
  assert.deepEqual(heard.map(x => x.buffer), ["Drum"]);
  heard[0].onended();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(heard.map(x => x.buffer), ["Drum", "round"]);
});

test("audio failures are handled without interrupting play", async () => {
  const { player, heard, errors } = session(async () => { throw Error("Unavailable"); });
  await player.play("paint");
  assert.equal(heard.length, 0);
  assert.equal(errors.length, 1);
});

test("the five local effects contain audible, unclipped mono PCM with quiet tails", () => {
  for (const [name, seconds] of Object.entries({ pop: .3, retry: .4, paint: .3, round: 1, finish: 2.6 })) {
    const bytes = readFileSync(new URL("./sounds/" + name + ".wav", import.meta.url));
    assert.equal(bytes.toString("ascii", 8, 12), "WAVE");
    assert.equal(bytes.readUInt16LE(22), 1);
    assert.equal(bytes.readUInt32LE(24), 24000);
    assert.equal(bytes.readUInt16LE(34), 16);
    assert.equal((bytes.length - 44) / 48000, seconds);
    let peak = 0;
    for (let i = 44; i < bytes.length; i += 2) peak = Math.max(peak, Math.abs(bytes.readInt16LE(i)));
    assert.ok(peak > 4000 && peak < 30000, name);
    assert.ok(Math.abs(bytes.readInt16LE(bytes.length - 2)) < 32, name);
  }
});

test("live instruments overlap within a limit and stop on exit or ordinary feedback", async () => {
  const { player, heard } = session();
  const live = { live: () => "key" };
  await Promise.all(Array.from({ length: 8 }, () => player.play(live)));
  assert.equal(heard.filter(n => !n.stopped).length, 6);
  await player.play("pop");
  assert(heard.slice(0, 8).every(n => n.stopped));
  await player.play(live);
  player.stop();
  assert(heard.every(n => n.stopped));
});
