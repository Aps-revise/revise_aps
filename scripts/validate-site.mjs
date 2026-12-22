import { readFileSync, existsSync, writeFileSync, unlinkSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";

const fail = (message) => {
  console.error(`FAIL: ${message}`);
  process.exitCode = 1;
};
const pass = (message) => console.log(`PASS: ${message}`);

const htmlPath = resolve("index.html");
if (!existsSync(htmlPath)) {
  fail("index.html is missing");
  process.exit(1);
}
const html = readFileSync(htmlPath, "utf8");

if (!html.includes('href="./classe.html"')
 || !html.includes('id="apsSteps"')
 || !html.includes('id="apsFeatures"')
 || !html.includes('id="apsPublicTraining"')
 || !html.includes('id="apsPricing"')
 || !html.includes('J\'ai déjà un compte')) {
  fail("The homepage is missing its clear class access path or key explanations");
} else {
  pass("Homepage has clear class access, sign-in, steps and revision explanations");
}
if (html.includes("Premium 7 jours")
 || html.includes("Premium 30 jours")
 || html.includes("3,99 €")
 || html.includes("7,99 €")
 || html.includes('id="apsPricingIndividual"')) {
  fail("Unavailable subscription prices or inactive pricing controls are still shown on the homepage");
} else {
  pass("Homepage no longer shows unavailable subscriptions or inactive pricing controls");
}

const classPagePath = resolve("classe.html");
if (!existsSync(classPagePath)) {
  fail("The dedicated class signup page is missing");
} else {
  const classPage = readFileSync(classPagePath, "utf8");
  if (!classPage.includes('functions.invoke("create-student-account"')
   || !classPage.includes('const CLASS_CODE="MWKTWN2H5J";')
   || !classPage.includes('id="firstName"')
   || !classPage.includes('id="lastName"')) {
    fail("The dedicated class signup page is missing its student account flow");
  } else {
    pass("Dedicated class signup page has two student fields and the school access flow");
  }
  if (!classPage.includes('client.auth.getSession()')
   || !classPage.includes('if(data?.session?.user)')
   || !classPage.includes('window.location.replace("./");')) {
    fail("The dedicated class link does not resume an existing student session");
  } else {
    pass("Existing signed-in students are redirected directly to their revision space");
  }
  const classScripts = [...classPage.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)]
    .filter((match) => !/\bsrc\s*=/.test(match[1]) && match[2].trim().length > 0);
  for (let index = 0; index < classScripts.length; index += 1) {
    const tempFile = join(tmpdir(), `revise-aps-class-${process.pid}-${index}.cjs`);
    writeFileSync(tempFile, classScripts[index][2], "utf8");
    const check = spawnSync(process.execPath, ["--check", tempFile], { encoding: "utf8" });
    try { unlinkSync(tempFile); } catch {}
    if (check.status !== 0) fail(`Class signup script has a JavaScript syntax error:\\n${check.stderr || check.stdout}`);
    else pass("Dedicated class signup JavaScript parses");
  }
}

const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
const idSet = new Set(ids);
const duplicates = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
if (duplicates.length) fail(`Duplicate HTML IDs: ${duplicates.join(", ")}`);
else pass(`No duplicate IDs (${ids.length} IDs checked)`);

const missingApsElements = [...new Set(
  [...html.matchAll(/apsEl\(["']([^"']+)["']\)/g)]
    .map((match) => match[1])
    .filter((id) => !idSet.has(id) && id !== "apsSeatCount")
)];
if (missingApsElements.length) fail(`Missing apsEl() targets: ${missingApsElements.join(", ")}`);
else pass("All static apsEl() references resolve");

const missingAnchors = [...new Set(
  [...html.matchAll(/href=["']#([^"'\s]+)["']/g)]
    .map((match) => match[1])
    .filter((id) => !idSet.has(id))
)];
if (missingAnchors.length) fail(`Missing in-page anchors: ${missingAnchors.join(", ")}`);
else pass("All in-page links resolve");

const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)]
  .filter((match) => !/\bsrc\s*=/.test(match[1]) && match[2].trim().length > 0);
for (let index = 0; index < inlineScripts.length; index += 1) {
  const tempFile = join(tmpdir(), `revise-aps-inline-${process.pid}-${index}.cjs`);
  writeFileSync(tempFile, inlineScripts[index][2], "utf8");
  const check = spawnSync(process.execPath, ["--check", tempFile], { encoding: "utf8" });
  try { unlinkSync(tempFile); } catch {}
  if (check.status !== 0) {
    fail(`Inline script ${index + 1} has a JavaScript syntax error:\n${check.stderr || check.stdout}`);
  } else {
    pass(`Inline script ${index + 1} parses (${inlineScripts[index][2].length.toLocaleString("en-US")} characters)`);
  }
}

if (!html.includes('data-aps-signup-type="individual"')
 || !html.includes('data-aps-signup-type="training_center"')
 || !html.includes('id="apsStudentClassCode"')) {
  fail("The three account paths (personal, school, student) are incomplete");
} else {
  pass("Personal, school and student signup paths are present");
}

if (!html.includes('id="apsInviteNotice"')
 || !html.includes('document.body.classList.add("aps-school-invite-mode")')
 || !html.includes('codeInput.value=inviteCode;')
 || !html.includes('apsEl("apsStudentClassCodeWrap").hidden=true;')
 || !html.includes('apsEl("apsSignupButtonText").textContent="Créer mon accès gratuit";')) {
  fail("The simplified free class-invitation signup flow is incomplete");
} else {
  pass("Class invitation opens a guided free signup with the school code prefilled");
}

if (!html.includes('functions.invoke("create-student-account"')
 || !html.includes('mode:"login"')
 || !html.includes('apsInvoke("save-attempt"')) {
  fail("Student onboarding, school login or quiz-result submission wiring is missing");
} else {
  pass("Student onboarding, school login and quiz-result submission wiring is present");
}

if (!html.includes('id="apsStudentLoginForm"')
 || !html.includes('apsEl("apsStudentLoginForm").addEventListener("submit",apsStudentLogin)')
 || !html.includes('mode:"login"')) {
  fail("The school-code login path is missing or not wired");
} else {
  pass("School-code student login form is wired");
}

if (!html.includes('if(login){')
 || !html.includes('apsEl("apsLoginForm").hidden=false;')
 || !html.includes('apsEl("apsStudentLoginForm").hidden=true;')) {
  fail("The normal login form does not reset after student login");
} else {
  pass("Login view resets to the standard email/password form");
}

if (!html.includes('if(doneEl)doneEl.textContent="0";')
 || !html.includes('if(bestEl)bestEl.textContent="—";')) {
  fail("Remote progress counters are not reset between accounts");
} else {
  pass("Progress counters reset before loading another account");
}

if (/SUPABASE_SERVICE_ROLE_KEY|sb_secret_[A-Za-z0-9_]+/.test(html)) {
  fail("A server-side Supabase secret appears in the public HTML");
} else {
  pass("No service-role or Supabase secret key found in public HTML");
}

const manifestPath = resolve("manifest.webmanifest");
if (!existsSync(manifestPath)) {
  fail("manifest.webmanifest is missing");
} else {
  try {
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    for (const icon of manifest.icons ?? []) {
      if (!existsSync(resolve(icon.src))) fail(`Manifest icon is missing: ${icon.src}`);
    }
    pass("Web app manifest is valid JSON and its icons exist");
  } catch (error) {
    fail(`Invalid web app manifest: ${error.message}`);
  }
}

const swPath = resolve("sw.js");
if (!existsSync(swPath)) {
  fail("sw.js is missing");
} else {
  const sw = readFileSync(swPath, "utf8");
  const cacheVersion = sw.match(/const CACHE=["']([^"']+)["']/);
  if (!cacheVersion) fail("Service worker cache version is missing");
  const fileList = sw.match(/const FILES=\[([^\]]+)\]/);
  if (!fileList) fail("Service worker precache file list is missing");
  else {
    const files = [...fileList[1].matchAll(/["']([^"']+)["']/g)].map((match) => match[1]);
    for (const file of files) {
      if (!existsSync(resolve(file))) fail(`Service worker precache file is missing: ${file}`);
    }
    pass(`Service worker cache version present; ${files.length} precache paths checked`);
  }
  const tempFile = join(tmpdir(), `revise-aps-sw-${process.pid}.cjs`);
  writeFileSync(tempFile, sw, "utf8");
  const check = spawnSync(process.execPath, ["--check", tempFile], { encoding: "utf8" });
  try { unlinkSync(tempFile); } catch {}
  if (check.status !== 0) fail(`Service worker JavaScript syntax error:\n${check.stderr || check.stdout}`);
  else pass("Service worker JavaScript parses");
}

const openSections = (html.match(/<section\b/gi) ?? []).length;
const closeSections = (html.match(/<\/section\s*>/gi) ?? []).length;
if (openSections !== closeSections) fail(`Section tags are unbalanced: ${openSections} open / ${closeSections} close`);
else pass(`Section tags are balanced (${openSections} sections)`);

if (process.exitCode) process.exit(1);
console.log("\nRévise APS static validation completed successfully.");
