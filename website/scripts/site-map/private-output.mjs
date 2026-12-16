import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { lstat, mkdir, open, readFile, rename, unlink } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import process from "node:process";
import { promisify } from "node:util";

const exec = promisify(execFile);
const windowsAcl = String.raw`
$ErrorActionPreference = 'Stop'
$path = $env:SHK_CHECK_PRIVATE_PATH
$owner = [Security.Principal.WindowsIdentity]::GetCurrent().User
$trusted = @($owner.Value, 'S-1-5-18', 'S-1-5-32-544')
if ($env:SHK_CREATE_PRIVATE_DIRECTORY -eq 'true') {
  $acl = New-Object Security.AccessControl.DirectorySecurity
  $acl.SetOwner($owner)
  $acl.SetAccessRuleProtection($true, $false)
  foreach ($sid in $trusted) {
    $identity = New-Object Security.Principal.SecurityIdentifier($sid)
    $rule = New-Object Security.AccessControl.FileSystemAccessRule(
      $identity, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
    $acl.AddAccessRule($rule)
  }
  [IO.Directory]::CreateDirectory($path, $acl) | Out-Null
}
$item = Get-Item -Force -LiteralPath $path
if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { exit 1 }
$acl = if ($item.PSIsContainer) { [IO.Directory]::GetAccessControl($path) } else { [IO.File]::GetAccessControl($path) }
if ($acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -ne $owner.Value) { exit 1 }
$rules = $acl.GetAccessRules($true, $true, [Security.Principal.SecurityIdentifier])
foreach ($rule in $rules) {
  if ($rule.AccessControlType -eq 'Allow' -and $rule.IdentityReference.Value -notin $trusted) { exit 1 }
}
`;

async function checkWindows(path, create = false) {
  try {
    await exec("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", windowsAcl], {
      env: { ...process.env, SHK_CHECK_PRIVATE_PATH: path, SHK_CREATE_PRIVATE_DIRECTORY: String(create) },
      windowsHide: true,
    });
  } catch {
    throw new Error("Windows could not verify an owner-only reading-view ACL");
  }
}

export async function rejectRedirects(path) {
  for (let part = path; ; part = dirname(part)) {
    const info = await lstat(part);
    if (info.isSymbolicLink()) {
      throw new Error("Reading-view paths cannot use symbolic links or junctions");
    }
    if (process.platform !== "win32" &&
        ((info.uid !== 0 && info.uid !== process.getuid()) ||
         ((info.mode & 0o022) !== 0 && (info.mode & 0o1000) === 0))) {
      throw new Error("A reading-view ancestor has unsafe ownership or write permissions");
    }
    if (dirname(part) === part) return;
  }
}

async function optionalStat(path) {
  try { return await lstat(path); } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return null;
  }
}

export async function verifyPrivate(path, directory) {
  const info = await lstat(path);
  if (directory ? !info.isDirectory() : !info.isFile() || info.nlink !== 1) {
    throw new Error("Reading-view output must use private directories and unlinked regular files");
  }
  if (process.platform === "win32") {
    await checkWindows(path);
  } else if (info.uid !== process.getuid() || (info.mode & 0o077) !== 0) {
    throw new Error("Reading-view output must be owned by the current user with no group or other permissions");
  }
}

export async function privateOutput(configured, suffix) {
  if (configured !== undefined) return resolve(configured);
  const directory = join(homedir(), ".shk-site-map-" + suffix);
  await rejectRedirects(dirname(directory));
  if (!(await optionalStat(directory))) {
    if (process.platform === "win32") {
      await checkWindows(directory, true);
    } else {
      await mkdir(directory, { mode: 0o700 }).catch((error) => {
        if (error.code !== "EEXIST") throw error;
      });
    }
  }
  await verifyPrivate(directory, true);
  return join(directory, "SHK_CURRENT_SITE_MAP.md");
}

export async function readPrivate(path) {
  const directory = dirname(path);
  await rejectRedirects(directory);
  await verifyPrivate(directory, true);
  if (!(await optionalStat(path))) return null;
  await verifyPrivate(path, false);
  return readFile(path, "utf8");
}

export async function replacePrivate(path, next, previous) {
  if (await readPrivate(path) !== previous) throw new Error("Reading view changed during generation");
  if (next === previous) return;
  const temporary = join(dirname(path), "." + basename(path) + "." + randomUUID());
  const file = await open(temporary, "wx", 0o600);
  try {
    await verifyPrivate(temporary, false);
    await file.writeFile(next, "utf8");
    await file.close();
    if (await readPrivate(path) !== previous) throw new Error("Reading view changed during generation");
    await rename(temporary, path);
    await verifyPrivate(path, false);
  } finally {
    await file.close();
    await unlink(temporary).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
  }
}
