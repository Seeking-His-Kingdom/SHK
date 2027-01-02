import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { stagePreview } from "./stage-preview.mjs";

test("a preview requires a pinned commit and an explicit publish flag", () => {
  for (const args of [[], ["main"], ["abcdef0"], ["a".repeat(40), "--force"], ["a".repeat(40), "--publish", "main"]]) {
    assert.throws(() => stagePreview(args), /Usage/u);
  }
});

test("a patch can interrupt a preview and the original preview can resume without mixing files", t => {
  const dir = mkdtempSync(join(tmpdir(), "shk-preview-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const remote = join(dir, "remote.git");
  const git = (...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();
  git("init", "-q", "-b", "main");
  git("config", "user.name", "Preview test");
  git("config", "user.email", "preview@example.invalid");
  git("init", "-q", "--bare", remote);
  git("remote", "add", "origin", remote);
  const commit = (name) => {
    writeFileSync(join(dir, name), name);
    git("add", name);
    git("commit", "-qm", name);
    return git("rev-parse", "HEAD");
  };
  const base = commit("base");
  git("push", "-q", "origin", "main", "main:staging");
  const tip = branch => git("--git-dir=" + remote, "rev-parse", "refs/heads/" + branch);
  git("switch", "-qc", "dev-v0.4.0");
  const preview = commit("preview");
  git("switch", "-qc", "dev-v0.3.3", "main");
  const patch = commit("patch");
  writeFileSync(join(dir, "base"), "uncommitted");
  const status = git("status", "--porcelain");
  assert.equal(stagePreview([preview], dir).dryRun, true);
  assert.equal(tip("staging"), base);
  assert.equal(stagePreview([preview, "--publish"], dir).revision, preview);
  for (const source of [patch, preview]) {
    const before = tip("staging");
    const result = stagePreview([source, "--publish"], dir);
    assert.equal(result.action, "snapshot");
    assert.equal(tip("staging"), result.revision);
    assert.equal(git("show", "-s", "--format=%P", result.revision), before);
    assert.equal(git("rev-parse", result.revision + "^{tree}"), git("rev-parse", source + "^{tree}"));
    assert.equal(stagePreview([source, "--publish"], dir).action, "unchanged");
  }
  assert.equal(tip("main"), base);
  assert.equal(git("rev-parse", "HEAD"), patch);
  assert.equal(git("rev-parse", "dev-v0.4.0"), preview);
  assert.equal(git("status", "--porcelain"), status);
});
