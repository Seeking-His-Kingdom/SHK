import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import process from "node:process";

const files = ["scripts/site-map/site-map.test.mjs", "scripts/site-map/search.test.mjs", "scripts/linux-proof.test.mjs"];
if (process.env.GITHUB_ACTIONS === "true") {
  assert.equal(process.platform, "linux");
  assert.equal(process.env.WORKERS_CI_BRANCH, undefined);
}
if (process.env.WORKERS_CI_BRANCH === undefined) {
  files.push("scripts/site-map/private-output.test.mjs");
} else {
  assert.equal(process.env.WORKERS_CI_BRANCH, "react");
  assert.equal(process.env.SHK_DEPLOY_TARGET, "staging");
  assert.match(process.env.WORKERS_CI_COMMIT_SHA ?? "", /^[a-f0-9]{40}$/u);
}
execFileSync(process.execPath, ["--test", ...files], { stdio: "inherit" });
