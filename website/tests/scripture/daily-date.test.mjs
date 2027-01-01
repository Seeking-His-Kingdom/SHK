import test from "node:test";
import assert from "node:assert/strict";
import { centralDay, dailyPsalm } from "../../app/shared/scripture/daily-date.ts";
import { dailyReadingDate, shiftDay, shiftMonth } from "../../app/shared/scripture/daily-navigation.ts";
import { devotionalPlan, devotionalSearch } from "../../app/shared/scripture/devotional.ts";

test("Daily links accept real past dates and reject future or invalid dates", () => {
  const today = "2028-03-01";
  for (const requested of [null, "", "2028-03-02", "2027-02-29", "2028-02-30", "March 1", "2028-2-2"]) {
    assert.equal(dailyReadingDate(requested, today), today);
  }
  assert.equal(dailyReadingDate("2028-02-29", today), "2028-02-29");
  assert.equal(dailyReadingDate("2026-12-25", today), "2026-12-25");
  const date = dailyReadingDate("2027-03-28", today);
  assert.equal(dailyPsalm(date), 1);
  assert.equal(devotionalPlan(date).day, 87);
  assert.equal(devotionalSearch(date), "?mode=devotional&date=2027-03-28");
});

test("day arrows work both ways across year, leap day and Central time changes", () => {
  for (const [from, to] of [
    ["2026-12-31", "2027-01-01"], ["2027-02-28", "2027-03-01"],
    ["2028-02-28", "2028-02-29"], ["2028-02-29", "2028-03-01"],
    ["2027-03-14", "2027-03-15"], ["2027-11-07", "2027-11-08"],
  ]) {
    assert.equal(shiftDay(from, 1), to);
    assert.equal(shiftDay(to, -1), from);
  }
});

test("calendar paging keeps a valid date in shorter months", () => {
  assert.equal(shiftMonth("2028-03-31", -1), "2028-02-29");
  assert.equal(shiftMonth("2027-01-31", 1), "2027-02-28");
  assert.equal(shiftMonth("2027-01-17", -1), "2026-12-17");
  assert.equal(shiftMonth("2027-12-31", 1), "2028-01-31");
});

test("Chicago midnight starts the Psalm rotation and Easter anchors it", () => {
  assert.equal(dailyPsalm(centralDay(new Date("2027-01-01T05:59:59Z"))), null);
  assert.equal(dailyPsalm(centralDay(new Date("2027-01-01T06:00:00Z"))), 65);
  assert.equal(dailyPsalm(centralDay(new Date("2027-03-28T04:59:59Z"))), 150);
  assert.equal(dailyPsalm(centralDay(new Date("2027-03-28T05:00:00Z"))), 1);
  assert.equal(dailyPsalm("2027-03-29"), 2);
});

test("each calendar day counts once through DST, New Year and leap day", () => {
  for (let i = 0; i < 800; i++) {
    const day = centralDay(new Date(Date.UTC(2027, 0, 1 + i, 12)));
    assert.equal(dailyPsalm(day), (64 + i) % 150 + 1);
  }
});
