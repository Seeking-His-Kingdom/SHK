import assert from "node:assert/strict";
import { test } from "node:test";
import { requireLinux, requireMainTip } from "./linux-proof.mjs";

const sha = "a".repeat(40);
const repo = { id: 1080629011 };
const ok = { status: "completed", conclusion: "success" };
const run = { ...ok, id: 12, run_attempt: 2, head_branch: "react", head_sha: sha, repository: repo,
  head_repository: repo, event: "push", path: ".github/workflows/shk-sitemap-linux.yml" };
const step = { ...ok, name: "Run complete Site Map suite" };
const job = { ...ok, name: "Linux Site Map", head_sha: sha, run_id: 12, steps: [step] };

function check(runs, jobs = [job], branch = "react") {
  return requireLinux(sha, branch, async path => {
    if (path === "actions/runs?branch=" + branch + "&event=push&head_sha=" + sha) {
      return { total_count: runs.length, workflow_runs: runs };
    }
    assert.equal(path, "actions/runs/12/attempts/2/jobs");
    return { jobs };
  }, 1);
}

test("staging requires the exact successful Linux push and attempt", async () => {
  assert.deepEqual(await check([run]), { run: 12, attempt: 2 });
  for (const change of [{ head_sha: "b".repeat(40) }, { head_branch: "main" }, { head_repository: { id: 1 } },
    { event: "pull_request" }, { path: "wrong" }, { conclusion: "failure" }, { status: "queued" },
    { conclusion: "cancelled" }]) await assert.rejects(check([{ ...run, ...change }]));
  await assert.rejects(check([]));
  await assert.rejects(check([run, run]));
  await assert.rejects(check([run], []));
  await assert.rejects(check([run], [{ ...job, steps: [{ ...step, conclusion: "skipped" }] }]));
  await assert.rejects(requireLinux(sha, "react", async () => { throw Error("offline"); }));
});

test("production requires Linux evidence for main and rejects a superseded build", async () => {
  await assert.rejects(check([run], [job], "main"));
  assert.deepEqual(await check([{ ...run, head_branch: "main" }], [job], "main"), { run: 12, attempt: 2 });
  const tip = async path => {
    assert.equal(path, "git/ref/heads/main");
    return { ref: "refs/heads/main", object: { type: "commit", sha } };
  };
  await requireMainTip(sha, tip);
  await assert.rejects(requireMainTip("b".repeat(40), tip), /superseded/u);
});
