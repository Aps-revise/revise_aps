import { readFileSync, existsSync, writeFileSync, unlinkSync } from "node:fs";
import { resolve, dirname, join, extname } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";

let failed = false;
const fail = (message) => { failed = true; console.error("FAIL: " + message); };
const pass = (message) => console.log("PASS: " + message);
const htmlFiles = [
  "index.html", "classe.html", "plateforme.html", "ecoles.html", "tarifs.html",
  "faq.html", "404.html", "mentions-legales.html", "confidentialite.html", "conditions.html", "cookies.html", "assistance.html", "donnees-personnelles.html", "assistance.html", "donnees-personnelles.html"
];

const pages = new Map();
for (const file of htmlFiles) {
  if (!existsSync(resolve(file))) { fail(file + " is missing"); continue; }
  const html = readFileSync(resolve(file), "utf8");
  pages.set(file, html);
  if (!/^<!doctype html>/i.test(html.trim())) fail(file + " is missing its HTML doctype");
  if (!/<html lang="fr"/i.test(html)) fail(file + " is missing lang=fr");
  if (!/<title>[^<]+<\/title>/i.test(html)) fail(file + " is missing a page title");
  if (!/<meta name="description" content="[^"]+"/i.test(html)) fail(file + " is missing its SEO description");
  if (!/<meta http-equiv="Content-Security-Policy"/i.test(html)) fail(file + " is missing its browser Content Security Policy");
  if (/\b(beta|bêta|version de test|site de test|coming soon)\b/i.test(html.replace(/data:image\/[^;]+;base64,[A-Za-z0-9+/=]+/g, ""))) {
    fail(file + " still contains public beta/test wording");
  }

  const withoutCode = html
    .replace(/data:image\/[^;]+;base64,[A-Za-z0-9+/=]+/g, "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, "");
  const ids = [...withoutCode.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
  const duplicates = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
  if (duplicates.length) fail(file + " has duplicate static IDs: " + duplicates.join(", "));

  const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)]
    .filter((match) => !/\bsrc\s*=/.test(match[1]) && match[2].trim());
  for (let index = 0; index < inlineScripts.length; index += 1) {
    const temp = join(tmpdir(), "revise-aps-" + process.pid + "-" + file.replace(/[^a-z0-9]/gi, "-") + "-" + index + ".cjs");
    writeFileSync(temp, inlineScripts[index][2], "utf8");
    const result = spawnSync(process.execPath, ["--check", temp], { encoding: "utf8" });
    try { unlinkSync(temp); } catch {}
    if (result.status !== 0) fail(file + " inline script " + (index + 1) + " has a syntax error: " + (result.stderr || result.stdout));
  }

  const stylesheets = [...html.matchAll(/<link\b[^>]*\brel=["']stylesheet["'][^>]*\bhref=["']([^"']+)["']/gi)].map((match) => match[1]);
  for (const href of stylesheets) {
    if (/^https?:\/\//i.test(href) || href.startsWith("//")) continue;
    const target = resolve(dirname(resolve(file)), href.split("?")[0]);
    if (!existsSync(target)) fail(file + " references missing stylesheet " + href);
  }

  const externalScripts = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map((match) => match[1]);
  for (const src of externalScripts) {
    if (/^https?:\/\//i.test(src) || src.startsWith("//")) continue;
    const target = resolve(dirname(resolve(file)), src.split("?")[0]);
    if (!existsSync(target)) fail(file + " references missing script " + src);
  }

  const hrefs = [...withoutCode.matchAll(/\bhref=["']([^"']+)["']/gi)].map((match) => match[1]);
  for (const href of hrefs) {
    if (/^(https?:|mailto:|tel:|data:|javascript:|\/\/)/i.test(href)) continue;
    const [pathPart, hashPart] = href.split("#");
    const cleanPath = (pathPart || "").split("?")[0];
    const targetFile = cleanPath === "" ? file : cleanPath === "./" ? "index.html" : cleanPath.replace(/^\.\//, "");
    if (targetFile && !existsSync(resolve(targetFile))) { fail(file + " has a broken local link: " + href); continue; }
    if (hashPart) {
      const targetHtml = pages.get(targetFile || file) || (existsSync(resolve(targetFile || file)) ? readFileSync(resolve(targetFile || file), "utf8") : "");
      const targetStatic = targetHtml.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "").replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, "");
      if (!new RegExp("\\bid=[\"']" + hashPart.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[\"']").test(targetStatic)) {
        fail(file + " links to a missing anchor: " + href);
      }
    }
  }
  pass(file + " structure and inline JavaScript checked");
}

for (const file of ["assets/app.js", "assets/public.js"]) {
  const result = spawnSync(process.execPath, ["--check", resolve(file)], { encoding: "utf8" });
  if (result.status !== 0) fail(file + " has a JavaScript syntax error: " + (result.stderr || result.stdout));
  else pass(file + " JavaScript syntax checked");
}

const index = pages.get("index.html") || "";
if (!index.includes('data-aps-open-signup') || !index.includes('data-aps-open-login')) fail("Homepage is missing the signup/login actions");
const appJs = existsSync(resolve("assets/app.js")) ? readFileSync(resolve("assets/app.js"), "utf8") : "";
if (!appJs.includes('params.get("open")') || !appJs.includes("apsOpenSignup()") || !appJs.includes('apsShowSignupForm("student")')) fail("Direct signup routing for personal, school and student accounts is incomplete");
else pass("Direct signup routing for personal, school and student accounts checked");
if (!index.includes('href="mentions-legales.html"') || !index.includes('href="confidentialite.html"')) fail("Homepage is missing legal/privacy links");
if (/3,99\s*€|7,99\s*€|50\s*€|100\s*€|Pass 7 jours|École Premium/.test(index)) fail("Unactivated subscription prices are displayed on the homepage");
if (/SUPABASE_SERVICE_ROLE_KEY|sb_secret_[A-Za-z0-9_]+/.test(index)) fail("A server-side Supabase secret appears in public HTML");
else pass("No server-side Supabase secret found in public HTML");

const classPage = pages.get("classe.html") || "";
if (!classPage.includes('functions.invoke("create-student-account"') || !classPage.includes('const CLASS_CODE="MWKTWN2H5J";')) fail("Student invitation signup flow is missing");
if (!classPage.includes("client.auth.getSession()") || !classPage.includes('window.location.replace("./");')) fail("Existing student session is not resumed by the class invitation page");
else pass("Student invitation and existing-session flow checked");

for (const file of ["assets/public.css", "assets/public.js", "assets/app.css", "assets/app.js", "assets/clarity-refresh.css", "assets/design-refresh.css", "favicon.svg", "manifest.webmanifest", "sw.js"]) {
  if (!existsSync(resolve(file))) fail("Required public asset is missing: " + file);
}
try {
  const manifest = JSON.parse(readFileSync(resolve("manifest.webmanifest"), "utf8"));
  for (const icon of manifest.icons ?? []) if (!existsSync(resolve(icon.src))) fail("Manifest icon is missing: " + icon.src);
  pass("Web app manifest and icons checked");
} catch (error) { fail("Invalid web app manifest: " + error.message); }

for (const file of ["assets/app.js", "assets/public.js"]) {
  if (!existsSync(resolve(file))) continue;
  const temp = join(tmpdir(), "revise-aps-external-" + process.pid + "-" + file.replace(/[^a-z0-9]/gi, "-") + ".cjs");
  writeFileSync(temp, readFileSync(resolve(file), "utf8"), "utf8");
  const check = spawnSync(process.execPath, ["--check", temp], { encoding: "utf8" });
  try { unlinkSync(temp); } catch {}
  if (check.status !== 0) fail(file + " has a syntax error: " + (check.stderr || check.stdout));
  else pass(file + " syntax checked");
}

const sw = existsSync(resolve("sw.js")) ? readFileSync(resolve("sw.js"), "utf8") : "";
const cachedFiles = [...(sw.match(/const FILES = \[([\s\S]*?)\];/) || [])[1]?.matchAll(/["']([^"']+)["']/g) || []].map((match) => match[1]);
if (!cachedFiles.length) fail("Service worker cache list is missing");
for (const file of cachedFiles) if (!existsSync(resolve(file))) fail("Service worker references missing asset: " + file);
const swTemp = join(tmpdir(), "revise-aps-sw-" + process.pid + ".cjs");
if (sw) {
  writeFileSync(swTemp, sw, "utf8");
  const check = spawnSync(process.execPath, ["--check", swTemp], { encoding: "utf8" });
  try { unlinkSync(swTemp); } catch {}
  if (check.status !== 0) fail("Service worker syntax error: " + (check.stderr || check.stdout));
  else pass("Service worker syntax and precache paths checked (" + cachedFiles.length + " files)");
}

if (failed) process.exit(1);
console.log("\nRévise APS validation completed successfully.");
