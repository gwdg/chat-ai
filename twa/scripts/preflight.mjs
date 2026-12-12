#!/usr/bin/env node
// Bubblewrap fetches the web manifest and the launch icon while generating the
// Android project. chat-ai.academiccloud.de is behind Keycloak, so those static
// files must be exempted from the login (see README). This preflight fails with
// an actionable message instead of letting Bubblewrap report a JSON parse error
// from the Keycloak HTML page.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(
  readFileSync(path.join(root, "android", "twa-manifest.json"), "utf8"),
);

const targets = [
  { name: "web manifest", url: manifest.webManifestUrl, json: true },
  { name: "launch icon", url: manifest.iconUrl, json: false },
  { name: "maskable icon", url: manifest.maskableIconUrl, json: false },
].filter((target) => target.url);

const failures = [];
for (const target of targets) {
  try {
    const response = await fetch(target.url, { redirect: "follow" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const type = response.headers.get("content-type") || "";
    if (target.json) {
      JSON.parse(await response.text());
    } else {
      if (!type.startsWith("image/")) {
        throw new Error(`not an image (content-type ${type || "missing"})`);
      }
      await response.arrayBuffer();
    }
    console.log(`  ok  ${target.name}: ${target.url}`);
  } catch (error) {
    failures.push(`${target.name}: ${target.url} -> ${error.message}`);
  }
}

if (failures.length) {
  console.error("");
  for (const line of failures) console.error(`  FAIL ${line}`);
  console.error(`
These files are fetched without a session, so the deployment must serve them
without the OIDC login (a 302 to keycloak.sso.gwdg.de breaks the build):

  /site.webmanifest
  /chat-ai-192.png
  /chat-ai-512.png
  /chat-ai-512-maskable.png
  /chat-ai-180.png
  /.well-known/assetlinks.json    (not needed for the build, required at runtime)

See README.md ("Static files must be public") for the Apache snippet.
`);
  process.exit(1);
}

console.log("Static files are publicly reachable.");
