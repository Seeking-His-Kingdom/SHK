import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import console from "node:console";
import process from "node:process";

// Never check out a branch, stage local changes or merge preview history into a release.
export function stagePreview(args, cwd = process.cwd()) {
  const [source, flag] = args;
  assert((args.length === 1 || (args.length === 2 && flag === "--publish")) && /^[a-f0-9]{40}$/u.test(source),
    "Usage: node scripts/stage-preview.mjs <full approved commit SHA> [--publish]");
  const git = (...command) => execFileSync("git", command, { cwd, encoding: "utf8" }).trim();
  assert.equal(git("cat-file", "-t", source), "commit");
  const ref = "refs/heads/staging";
  git("fetch", "--no-tags", "origin", ref);
  const previous = git("rev-parse", "FETCH_HEAD");
  const tree = git("rev-parse", source + "^{tree}");
  const info = { previous, source, tree };
  if (tree === git("rev-parse", previous + "^{tree}")) return { ...info, action: "unchanged" };

  const advance = git("merge-base", previous, source) === previous;
  const action = advance ? "fast-forward" : "snapshot";
  if (!flag) return { ...info, action, dryRun: true };

  // For a patch during a longer preview, use exactly the selected tree. Keep the
  // old staging tip as the only parent so returning to either preview is safe.
  const revision = advance ? source : git("commit-tree", tree, "-p", previous, "-m", "Preview " + source);
  assert.equal(git("rev-parse", revision + "^{tree}"), tree);
  git("push", "--no-follow-tags", "origin", revision + ":" + ref);
  return { ...info, action, revision };
}

if (import.meta.main) console.log(stagePreview(process.argv.slice(2)));
