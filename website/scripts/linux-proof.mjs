import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";

const repo = "Seeking-His-Kingdom/SHK";
const workflow = ".github/workflows/shk-sitemap-linux.yml";
async function get(path) {
  const response = await globalThis.fetch("https://api.github.com/repos/" + repo + "/" + path,
    { redirect: "error", signal: globalThis.AbortSignal.timeout(8000), headers: { Accept: "application/vnd.github+json" } });
  assert.equal(response.status, 200, "GitHub evidence unavailable");
  return response.json();
}

// A slower build must never replace a newer staging or production revision.
export async function requireBranchTip(sha, branch, read = get) {
  assert(branch === "dev-v0.3.0" || branch === "main");
  assert.match(sha, /^[0-9a-f]{40}$/u);
  const tip = await read("git/ref/heads/" + branch);
  assert.equal(tip.ref, "refs/heads/" + branch);
  assert.equal(tip.object?.type, "commit");
  assert.equal(tip.object.sha, sha, "A newer branch revision superseded this build");
}

export async function requireLinux(sha, branch, read = get, attempts = 10, wait = delay) {
  assert(branch === "dev-v0.3.0" || branch === "react" || branch === "main");
  assert.match(sha, /^[0-9a-f]{40}$/);
  for (let i = 0; i < attempts; i++) {
    if (i) await wait(15000);
    const { workflow_runs: runs, total_count: count } = await read("actions/runs?branch=" + branch + "&event=push&head_sha=" + sha);
    assert.equal(count, runs.length, "Incomplete run list");
    const matches = runs.filter(r => r.path === workflow && r.repository?.id === 1080629011 &&
      r.head_repository?.id === 1080629011 && r.event === "push" && r.head_branch === branch && r.head_sha === sha);
    if (!matches.length) continue;
    assert.equal(matches.length, 1, "Ambiguous workflow evidence");
    const [run] = matches;
    if (run.status !== "completed") continue;
    assert.equal(run.conclusion, "success");
    assert(Number.isSafeInteger(run.id) && Number.isSafeInteger(run.run_attempt));
    const { jobs } = await read("actions/runs/" + run.id + "/attempts/" + run.run_attempt + "/jobs");
    const confirmed = items => items.filter(x => x.status === "completed" && x.conclusion === "success");
    const job = confirmed(jobs).find(j => j.name === "Linux Site Map" && j.head_sha === sha && j.run_id === run.id);
    assert(job && confirmed(job.steps).some(s => s.name === "Run complete Site Map suite"), "Missing test result");
    return { run: run.id, attempt: run.run_attempt };
  }
  throw new Error("No completed matching Linux run before deadline");
}
