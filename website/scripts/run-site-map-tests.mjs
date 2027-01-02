import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import process from "node:process";
import { checkBuild } from "./deploy-policy.mjs";

const files = ["scripts/site-map/site-map.test.mjs", "scripts/site-map/search.test.mjs",
  "scripts/linux-proof.test.mjs", "scripts/deploy-policy.test.mjs", "scripts/stage-preview.test.mjs"];
if (process.env.GITHUB_ACTIONS === "true") {
  assert.equal(process.platform, "linux");
  assert.equal(process.env.WORKERS_CI_BRANCH, undefined);
}
if (process.env.WORKERS_CI_BRANCH === undefined) {
  files.push("scripts/site-map/private-output.test.mjs");
} else {
  checkBuild(process.env.SHK_DEPLOY_TARGET, process.env.WORKERS_CI_COMMIT_SHA, process.env);
}
execFileSync(process.execPath, ["--test", ...files], { stdio: "inherit" });
