import test from "node:test";
import assert from "node:assert/strict";
import { gameNavigation, losesProgress, updateSession } from "./gameNavigation.ts";

const home = { screen: 0, entry: 0 };
const play = { screen: 1, entry: 1 };
const gallery = { screen: 2, entry: 2 };

test("refresh and tab close request a browser warning only while progress could be lost", () => {
  const browser = new globalThis.EventTarget();
  const session = { progress: "idle", finished: false };
  function warned() {
    const event = new globalThis.Event("beforeunload", { cancelable: true });
    Object.defineProperty(event, "returnValue", { writable: true, value: false });
    browser.dispatchEvent(event);
    assert.equal(event.returnValue, event.defaultPrevented);
    return event.defaultPrevented;
  }
  assert.equal(warned(), false);
  for (const progress of ["live", "pictures", "coloring", "temporary"]) {
    updateSession(session, { progress }, browser);
    assert.equal(warned(), true);
    updateSession(session, { finished: true }, browser);
    assert.equal(warned(), false);
    updateSession(session, { finished: false }, browser);
    assert.equal(warned(), true);
    updateSession(session, { progress: "idle" }, browser);
    assert.equal(warned(), false);
  }
});

test("live games guard the return to setup and navigation away, even with the same URL", () => {
  const path = "/games/group/who-am-i";
  for (const next of [{ pathname: path }, { pathname: "/games/group" }, { pathname: "/games/group/passphrase" }]) {
    assert.equal(losesProgress("live", path, next), true);
    assert.equal(losesProgress("idle", path, next), false);
    assert.equal(losesProgress("temporary", path, next), false);
  }
  assert.equal(losesProgress("live", path, { pathname: path, state: { gameSession: "/other" } }), true);
});

test("creating a session, reading Scripture and closing a gallery keep the game alive", () => {
  const pathname = "/games/children/the-creation-book";
  const session = { gameSession: pathname };
  for (const next of [
    { pathname, state: session },
    { pathname, mask: { pathname: "/bible" } },
    { pathname, state: { ...session, gameLevel: 2 } },
    { pathname, state: { ...session, gameLevel: 1 } },
  ]) assert.equal(losesProgress("live", pathname, next), false);
});

test("picture pickers retain work until the player actually leaves the game", () => {
  const pathname = "/games/children/windows-of-light";
  assert.equal(losesProgress("pictures", pathname, { pathname }), false);
  assert.equal(losesProgress("pictures", pathname, { pathname: "/games/children" }), true);
  const color = "/games/bible-in-color";
  for (const path of [color, color + "/creation", color + "/creation/day-one"]) {
    assert.equal(losesProgress("coloring", color, { pathname: path }), false);
  }
  assert.equal(losesProgress("coloring", color, { pathname: "/games/miscellaneous" }), true);
});

test("a round adds one history step for all turns and Back ends it once", () => {
  assert.equal(gameNavigation(null, home), undefined);
  const start = { screen: 1, entry: 0 };
  assert.equal(gameNavigation(home, start), "push");
  assert.equal(gameNavigation(start, start), undefined);
  assert.equal(gameNavigation(start, play), undefined);
  assert.equal(gameNavigation(play, play), undefined);
  assert.equal(gameNavigation(play, start), "back");
  assert.equal(gameNavigation(start, home), undefined);
  assert.equal(gameNavigation(home, start), "push");
});

test("an explicit reset or reload consumes the session without restoring private information", () => {
  const ended = { screen: 0, entry: 1 };
  assert.equal(gameNavigation(play, ended), "unwind");
  assert.equal(gameNavigation(ended, home), undefined);
  assert.equal(gameNavigation(null, ended), "unwind");
  assert.equal(gameNavigation(home, ended), "expired");
});

test("Back from the animal gallery returns to the book before the opening spread", () => {
  const change = { screen: 2, entry: 1 };
  assert.equal(gameNavigation(play, change), "push");
  assert.equal(gameNavigation(change, gallery), undefined);
  assert.equal(gameNavigation(gallery, change), "back");
  assert.equal(gameNavigation(change, play), undefined);
  assert.equal(gameNavigation(play, { screen: 1, entry: 0 }), "back");
  assert.equal(gameNavigation(gallery, { screen: 1, entry: 2 }), "unwind");
  assert.equal(gameNavigation(gallery, { screen: 2, entry: 0 }), "back");
});
