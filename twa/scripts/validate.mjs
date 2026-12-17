#!/usr/bin/env node
// Sanity checks for twa/android/twa-manifest.json and the icons it points at.
// Run from anywhere: `node twa/scripts/validate.mjs` (build.sh runs it first).
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = path.join(root, "android", "twa-manifest.json");

const errors = [];
const checks = [];
const fail = (message) => errors.push(message);
const ok = (message) => checks.push(message);

let manifest;
try {
  manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  ok(`manifest parses (${path.relative(process.cwd(), manifestPath)})`);
} catch (error) {
  console.error(`Cannot read ${manifestPath}: ${error.message}`);
  process.exit(1);
}

const required = [
  "packageId",
  "host",
  "name",
  "launcherName",
  "display",
  "themeColor",
  "backgroundColor",
  "startUrl",
  "iconUrl",
  "signingKey",
  "webManifestUrl",
  "fullScopeUrl",
  "minSdkVersion",
];
for (const key of required) {
  if (manifest[key] === undefined || manifest[key] === null || manifest[key] === "") {
    fail(`missing required field: ${key}`);
  }
}

// Android application ids: at least two segments, each starting with a letter,
// only letters/digits/underscore.
if (
  typeof manifest.packageId === "string" &&
  !/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(manifest.packageId)
) {
  fail(`packageId is not a valid Android application id: ${manifest.packageId}`);
} else if (manifest.packageId) {
  ok(`packageId ${manifest.packageId}`);
}

const host = manifest.host;
for (const field of ["fullScopeUrl", "webManifestUrl"]) {
  const value = manifest[field];
  if (typeof value !== "string") continue;
  let url;
  try {
    url = new URL(value);
  } catch {
    fail(`${field} is not a URL: ${value}`);
    continue;
  }
  if (url.protocol !== "https:") fail(`${field} must use https: ${value}`);
  if (url.hostname !== host) fail(`${field} host ${url.hostname} does not match host ${host}`);
}

if (typeof manifest.startUrl === "string" && !manifest.startUrl.startsWith("/")) {
  fail(`startUrl must start with "/": ${manifest.startUrl}`);
}
if (!["standalone", "fullscreen", "minimal-ui", "browser"].includes(manifest.display)) {
  fail(`unsupported display mode: ${manifest.display}`);
}
if (!Number.isInteger(manifest.appVersionCode) || manifest.appVersionCode < 1) {
  fail(`appVersionCode must be a positive integer, got ${manifest.appVersionCode}`);
}
if (typeof manifest.appVersion !== "string" || !/^\d+(\.\d+){1,3}$/.test(manifest.appVersion)) {
  fail(`appVersion must look like 1.2.3, got ${manifest.appVersion}`);
}
if (!Number.isInteger(manifest.minSdkVersion) || manifest.minSdkVersion < 24) {
  fail("minSdkVersion must be at least 24 (Bubblewrap enforces this)");
}

for (const field of ["themeColor", "backgroundColor"]) {
  if (typeof manifest[field] === "string" && !/^#[0-9a-f]{6}$/i.test(manifest[field])) {
    fail(`${field} must be a 6-digit hex colour, got ${manifest[field]}`);
  }
}

for (const field of ["iconUrl", "maskableIconUrl"]) {
  const value = manifest[field];
  if (!value) continue;
  let url;
  try {
    url = new URL(value);
  } catch {
    fail(`${field} is not a URL: ${value}`);
    continue;
  }
  if (url.protocol !== "https:") {
    fail(`${field} must use https: ${value}`);
  } else if (url.hostname !== host) {
    fail(`${field} host ${url.hostname} does not match host ${host}`);
  } else if (!/\.png$/i.test(url.pathname)) {
    fail(`${field} must point at a PNG: ${value}`);
  } else {
    ok(`${field} ${url.pathname}`);
  }
}

if (manifest.signingKey) {
  const { path: keyPath, alias } = manifest.signingKey;
  if (!keyPath || !alias) fail("signingKey needs both path and alias");
  else ok(`signing key ${keyPath} (alias ${alias})`);
}

if (Array.isArray(manifest.fingerprints) && manifest.fingerprints.length === 0) {
  ok("no fingerprints yet: add upload + Play App Signing SHA-256 before publishing");
}

for (const line of checks) console.log(`  ok  ${line}`);
if (errors.length) {
  console.error("");
  for (const line of errors) console.error(`  FAIL ${line}`);
  process.exit(1);
}
console.log(`\n${checks.length} checks passed.`);
