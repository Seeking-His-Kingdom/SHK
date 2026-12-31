import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { URL } from "node:url";
import { boardsPerGame } from "./children.ts";
import { guess, readerAges, satchelGame, stories } from "./satchelRound.ts";

const { firstSatchel, nextSatchel } = satchelGame();

test("six distinct story bundles each give three illustrated, sourced clues", () => {
  const sets = new Set();
  for (const [name, story] of Object.entries(stories)) {
    const items = story.clues.map(clue => clue[0]);
    assert.equal(items.length, 3);
    assert.equal(new Set(items).size, 3);
    sets.add(items.sort().join("|"));
    assert.ok(story.compare in stories && story.compare !== name);
    for (const [, prompt, answer, source] of story.clues) {
      assert.ok(!prompt.includes(name));
      assert.ok(answer.includes(name));
      assert.match(source, /\d+:\d+/);
    }
  }
  assert.equal(sets.size, boardsPerGame * 2);
  assert.equal(stories.Jonah.compare, "Noah");
  assert.equal(stories.Noah.compare, "Jonah");
});

test("David’s clues connect the shepherd king, Saul and Goliath to their pictures", () => {
  const { clues } = stories.David;
  assert.deepEqual(clues.map(([item]) => item), ["Crown", "Harp", "Sling"]);
  assert.match(clues[0][1], /shepherd.*king of Israel/i);
  assert.match(clues[1][1], /harp.*Saul/i);
  assert.match(clues[2][1], /sling.*defeat Goliath/i);
});

test("Esther becomes queen, receives Mordecai’s warning and risks her life for her people", () => {
  const { clues } = stories.Esther;
  assert.deepEqual(clues.map(([item]) => item), ["Crown", "Letter", "Scepter"]);
  assert.match(clues[0][1], /queen.*secret.*Jewish/i);
  assert.match(clues[1][1], /Mordecai.*danger/i);
  assert.match(clues[2][1], /risked my life.*save my people/i);
  assert.match(clues[2][2], /scepter.*safe/i);
});

test("Moses’s clues follow the rescue, God’s call and the Ten Commandments", () => {
  const { clues } = stories.Moses;
  assert.deepEqual(clues.map(([item]) => item), ["Basket", "Burning bush", "Stone tablets"]);
  assert.match(clues[0][1], /Pharaoh’s daughter.*basket.*Nile/i);
  assert.match(clues[1][1], /God called.*burning bush/i);
  assert.match(clues[2][1], /Ten Commandments.*two stone tablets/i);
});

test("Noah names the three pictures and links each moment to its own passage", () => {
  const { clues } = stories.Noah;
  assert.deepEqual(clues.map(([item]) => item), ["Ark", "Dove", "Rainbow"]);
  for (const [item, prompt] of clues) assert.match(prompt, new RegExp("\\b" + item + "\\b", "i"));
  assert.match(clues[0][1], /boat.*family.*animals/i);
  assert.match(clues[2][1], /promise/i);
  assert.deepEqual(clues.map(clue => clue[3]), ["Genesis 6:14–22, 7:7–9", "Genesis 8:8–9", "Genesis 9:11–17"]);
});

test("Jonah’s clues name the objects without requiring geography", () => {
  const { clues } = stories.Jonah;
  assert.deepEqual(clues.map(([item]) => item), ["Ship", "Shade plant", "Great fish"]);
  assert.match(clues[0][1], /God.*ship/i);
  assert.match(clues[1][1], /plant.*shade/i);
  assert.match(clues[2][1], /fish/i);
  for (const [, prompt] of clues) assert.doesNotMatch(prompt, /Joppa|Tarshish/);
});

test("Peter’s rock points to his name and the three denials come before the rooster", () => {
  const { clues } = stories.Peter;
  assert.deepEqual(clues.map(([item]) => item), ["Fishing net", "Rock", "Rooster"]);
  assert.match(clues[1][1], /name.*rock/i);
  assert.match(clues[1][2], /Simon.*Peter.*rock/i);
  assert.match(clues[2][1], /three times I said I didn’t know Jesus.*rooster/i);
});

test("retry keeps the inspected object, only a correct answer advances", () => {
  const board = { ...firstSatchel(() => 0), clue: 2 };
  assert.equal(nextSatchel(board, false), board);
  assert.equal(guess(board, "Esther"), board);
  for (const name of board.choices.filter(p => p !== board.person)) {
    const miss = guess(board, name);
    assert.deepEqual(miss, { ...board, missed: name });
    assert.equal(nextSatchel(miss, true), miss);
    assert.deepEqual(guess(miss, name), miss);
    const hit = guess(miss, board.person);
    assert.equal(hit.solved, true);
    assert.equal(hit.missed, undefined);
    assert.equal(guess(hit, name), hit);
    const next = nextSatchel(hit, false);
    assert.equal(next.clue, 0);
    assert.equal(next.solved, false);
  }
});

test("a game and replay cover all six people with three different choices each time", () => {
  for (let i = 0; i < 30; i++) {
    const random = () => i / 30;
    let board = firstSatchel(random);
    const seen = new Set();
    for (let j = 0; j < 6; j++) {
      assert.equal(new Set(board.choices).size, 3);
      assert.ok(board.choices.includes(board.person));
      assert.ok(board.choices.includes(stories[board.person].compare));
      assert.equal(board.played.length, j % boardsPerGame + 1);
      assert.equal(board.choices.filter(name => guess(board, name).solved).length, 1);
      seen.add(board.person);
      board = nextSatchel(guess(board, board.person), board.played.length === boardsPerGame, undefined, random);
    }
    assert.equal(seen.size, 6);
  }
});

test("the suggested reader age range is retained as internal metadata", () => {
  assert.deepEqual(readerAges, [7, 12]);
});

test("turning shuffle off follows Bible order for future satchels", () => {
  let board = firstSatchel(() => 0);
  const order = ["Noah", "Moses", "David", "Jonah", "Esther", "Peter"];
  assert.deepEqual(new Set(order), new Set(Object.keys(stories)));
  for (const name of [...order, order[0]]) {
    assert.equal(board.person, name);
    assert.equal(new Set(board.choices).size, 3);
    assert.ok(board.choices.includes(stories[name].compare));
    board = nextSatchel(guess(board, name), board.played.length === boardsPerGame, false);
  }
  const start = firstSatchel(() => 0);
  assert.equal(nextSatchel(guess(start, start.person), false, undefined, () => .999).person, "Peter");
});

test("every person and each answer slot can occur on the first satchel", () => {
  const people = new Set();
  const slots = new Set();
  for (let i = 0; i < 18; i++) {
    const board = firstSatchel(() => (i + .5) / 18);
    people.add(board.person);
    slots.add(board.choices.indexOf(board.person));
    assert.equal(board.solved, false);
    assert.equal(board.played.length, 1);
    assert.equal(new Set(board.choices).size, 3);
  }
  assert.deepEqual(people, new Set(Object.keys(stories)));
  assert.deepEqual(slots, new Set([0, 1, 2]));
});

const previewPath = new URL("../../staging-assets/games/satchel.v1.json", import.meta.url);
const preview = existsSync(previewPath) ? JSON.parse(readFileSync(previewPath, "utf8")) : undefined;
const skip = preview ? false : "No local Whose Satchel export";

test("local clues use the assigned pictures without revealing the answer", { skip }, () => {
  const images = new Set(), builtIn = new Set(), otherNames = new Set();
  assert.deepEqual(preview.order, ["Noah", "Joseph", "Moses", "David", "Elijah", "Jonah", "Esther", "Peter", "Zacchaeus"]);
  assert.deepEqual(preview.rounds.map(r => r.person), ["Joseph", "Elijah", "Zacchaeus"]);
  assert.equal(new Set(preview.rounds.map(r => r.id)).size, 3);
  for (const { person, clues, choices } of preview.rounds) {
    assert.equal(clues.length, 3);
    assert.equal(new Set(clues.map(c => c.label)).size, 3);
    assert.equal(choices.length, 3);
    assert.equal(new Set(choices).size, 3);
    assert(choices.includes(person));
    for (const name of choices) if (!preview.order.includes(name)) otherNames.add(name);
    for (const clue of clues) {
      for (const text of [clue.label, clue.prompt, clue.description]) {
        assert(text.trim() && !text.toLowerCase().includes(person.toLowerCase()));
      }
      if (clue.image) {
        assert.match(clue.image, /^satchel\/[a-z0-9-]+\.webp$/);
        assert(existsSync(new URL(clue.image, previewPath)));
        images.add(clue.image);
      } else builtIn.add(clue.item);
    }
  }
  assert.equal(images.size, 9);
  assert.equal(builtIn.size, 0);
  assert.deepEqual(otherNames, new Set(["Daniel", "Jairus", "Nicodemus"]));
  assert.doesNotMatch(JSON.stringify(preview), /https?:|sha256|candidate_link|unreviewed/i);
});

test("all local names can start in any slot, with retries and only the assigned alternatives", { skip }, () => {
  const game = satchelGame(preview);
  for (const [index, name] of preview.order.entries()) {
    const draft = preview.rounds.find(r => r.person === name);
    const variants = new Set();
    for (const swap of [.1, .9]) for (let slot = 0; slot < 3; slot++) {
      const rolls = [(index + .5) / preview.order.length, swap, (slot + .5) / 3];
      if (!draft) rolls.splice(1, 0, .1);
      const board = game.firstSatchel(() => rolls.shift());
      assert.equal(board.person, name);
      assert.equal(board.choices[slot], name);
      assert.equal(board.clues.length, 3);
      if (draft) {
        assert.deepEqual(new Set(board.choices), new Set(draft.choices));
        assert.deepEqual(board.clues, draft.clues);
      }
      variants.add(board.choices.join("|"));
      const wrong = board.choices[(slot + 1) % 3];
      const retry = guess({ ...board, clue: 2 }, wrong);
      assert.equal(retry.missed, wrong);
      assert.equal(retry.clue, 2);
      assert.equal(game.nextSatchel(retry, false), retry);
      assert.equal(guess(retry, name).solved, true);
    }
    assert.equal(variants.size, 6);
  }
});

test("Play Again continues the deck and keeps the previous trio out at the wrap", { skip }, () => {
  const game = satchelGame(preview);
  for (const mix of [true, false]) {
    for (const draw of [0, .37, .999]) {
      const random = () => draw;
      let board = game.firstSatchel(random);
      const start = preview.order.indexOf(board.person);
      let last = [];
      for (let cycle = 0; cycle < 3; cycle++) {
        const names = new Set();
        for (let i = 0; i < preview.order.length; i++) {
          assert(!last.includes(board.person));
          names.add(board.person);
          if (!mix) assert.equal(board.person, preview.order[(start+i) % preview.order.length]);
          const replay = board.played.length === boardsPerGame;
          if (replay) last = board.played;
          board = game.nextSatchel(guess(board, board.person), replay, mix, random);
        }
        assert.equal(names.size, preview.order.length);
      }
    }
  }
});
