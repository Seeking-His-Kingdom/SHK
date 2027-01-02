import assert from "node:assert/strict";
import { test } from "node:test";
import { requireLinux, requireBranchTip } from "./linux-proof.mjs";

const sha = "a".repeat(40);
const repo = { id: 1080629011 };
const ok = { status: "completed", conclusion: "success" };
const run = { ...ok, id: 12, run_attempt: 2, head_branch: "staging", head_sha: sha, repository: repo,
  head_repository: repo, event: "push", path: ".github/workflows/shk-sitemap-linux.yml" };
const step = { ...ok, name: "Run complete Site Map suite" };
const job = { ...ok, name: "Linux Site Map", head_sha: sha, run_id: 12, steps: [step] };

function check(runs, jobs = [job], branch = "staging") {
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
  for (const change of [{ head_sha: "b".repeat(40) }, { head_branch: "main" }, { head_branch: "react" },
    { head_branch: "games-v0.3.0" }, { head_repository: { id: 1 } },
    { event: "pull_request" }, { path: "wrong" }, { conclusion: "failure" }, { status: "queued" },
    { conclusion: "cancelled" }]) await assert.rejects(check([{ ...run, ...change }]));
  await assert.rejects(check([]));
  await assert.rejects(check([run, run]));
  await assert.rejects(check([run], []));
  await assert.rejects(check([run], [{ ...job, steps: [{ ...step, conclusion: "skipped" }] }]));
  for (const change of [{ head_sha: "b".repeat(40) }, { run_id: 11 }, { conclusion: "failure" }]) {
    await assert.rejects(check([run], [{ ...job, ...change }]), /Missing test result/u);
  }
  await assert.rejects(requireLinux(sha, "staging", async () => { throw Error("offline"); }));
  await assert.rejects(check([{ ...run, head_branch: "dev-v0.3.2" }], [job], "dev-v0.3.2"));
});

test("production requires separate Linux evidence for main", async () => {
  await assert.rejects(check([run], [job], "main"));
  assert.deepEqual(await check([{ ...run, head_branch: "main" }], [job], "main"), { run: 12, attempt: 2 });
});

test("only the latest staging and production commits pass final verification", async () => {
  for (const branch of ["staging", "main"]) {
    const tip = async path => {
      assert.equal(path, "git/ref/heads/" + branch);
      return { ref: "refs/heads/" + branch, object: { type: "commit", sha } };
    };
    await requireBranchTip(sha, branch, tip);
    await assert.rejects(requireBranchTip("b".repeat(40), branch, tip), /superseded/u);
    await assert.rejects(requireBranchTip(sha, branch, async () => ({
      ref: "refs/heads/react", object: { type: "commit", sha },
    })));
    await assert.rejects(requireBranchTip(sha, branch, async () => { throw Error("offline"); }), /offline/u);
  }
  await assert.rejects(requireBranchTip(sha, "games-v0.3.0", async () => ({})));
});
