import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { randomUUID } from "node:crypto";
import { chmod, link, lstat, mkdtemp, open, realpath, rm, symlink, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import process from "node:process";
import { after, before, test } from "node:test";
import { privateOutput, readPrivate, replacePrivate, verifyPrivate } from "./private-output.mjs";

if (process.platform === "linux" && process.env.WORKERS_CI === "1") {
  let fixtureRoot;
  const originalHome = process.env.HOME;
  const originalTemp = process.env.TMPDIR;

  before(async () => {
    // Workers Builds can give HOME and TMPDIR shared ancestors. Keep synthetic fixtures under the system temp directory.
    fixtureRoot = await mkdtemp(join(await realpath("/tmp"), "shk-site-map-ci-"));
    process.env.HOME = fixtureRoot;
    process.env.TMPDIR = fixtureRoot;
  });

  after(async () => {
    if (originalHome === undefined) delete process.env.HOME;
    else process.env.HOME = originalHome;
    if (originalTemp === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = originalTemp;
    if (fixtureRoot) await rm(fixtureRoot, { recursive: true, force: true });
  });
}

test("restricts initial, temporary and replacement files in a reusable private directory", async () => {
  const suffix = "test-" + randomUUID();
  const path = await privateOutput(undefined, suffix);
  const directory = dirname(path);
  try {
    assert.equal(await readPrivate(path), null);
    const pending = join(directory, ".synthetic-temporary");
    const handle = await open(pending, "wx", 0o600);
    try {
      await verifyPrivate(pending, false);
      if (process.platform !== "win32") assert.equal((await lstat(pending)).mode & 0o777, 0o600);
    } finally {
      await handle.close();
      await unlink(pending);
    }
    await replacePrivate(path, "synthetic first", null);
    await verifyPrivate(path, false);
    const prior = await lstat(path);
    await replacePrivate(path, "synthetic first", "synthetic first");
    assert.equal((await lstat(path)).mtimeMs, prior.mtimeMs);
    assert.equal(await privateOutput(undefined, suffix), path);
    await replacePrivate(path, "synthetic replacement", "synthetic first");
    assert.equal(await readPrivate(path), "synthetic replacement");

    const alias = join(directory, "hard-link");
    await link(path, alias);
    await assert.rejects(readPrivate(path), /unlinked regular files/);
    await unlink(alias);

    const redirected = join(directory, "redirect");
    await symlink(directory, redirected, process.platform === "win32" ? "junction" : "dir");
    await assert.rejects(readPrivate(join(redirected, "output.md")), /symbolic links or junctions/);
    await unlink(redirected);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("rejects shared POSIX destinations and permissive existing files",
    { skip: process.platform === "win32" }, async () => {
  const dir = await mkdtemp(join(tmpdir(), "shk-private-test-"));
  const path = join(dir, "output.md");
  try {
    await chmod(dir, 0o755);
    await assert.rejects(readPrivate(path), /no group or other permissions/);
    await chmod(dir, 0o700);
    await replacePrivate(path, "synthetic only", null);
    await chmod(path, 0o644);
    await assert.rejects(readPrivate(path), /no group or other permissions/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("rejects a Windows directory with an unrelated allow ACE",
    { skip: process.platform !== "win32" }, async () => {
  const path = await privateOutput(undefined, "test-" + randomUUID());
  const directory = dirname(path);
  try {
    const command = [
      "$ErrorActionPreference = 'Stop'",
      "$path = $env:SHK_SYNTHETIC_TEST_ACL",
      "$acl = [IO.Directory]::GetAccessControl($path)",
      "$sid = New-Object Security.Principal.SecurityIdentifier('S-1-1-0')",
      "$acl.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($sid,'ReadAndExecute','Allow')))",
      "[IO.Directory]::SetAccessControl($path,$acl)",
    ].join("; ");
    await promisify(execFile)("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", command], {
      env: { ...process.env, SHK_SYNTHETIC_TEST_ACL: directory }, windowsHide: true,
    });
    await assert.rejects(replacePrivate(path, "synthetic", null), /owner-only reading-view ACL/);
    await assert.rejects(lstat(path), { code: "ENOENT" });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
