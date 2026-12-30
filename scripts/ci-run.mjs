// Area: SHARED (CI). One command for Jenkins and for anyone locally: start the app (unless it is
// already running), wait for /api/health, run Cypress, stop the app, and report the outcome.
//
//   npm run test:ci                                  everything
//   TEST_LAYER=api TEST_MODULE=category npm run test:ci
//   TEST_TAGS="@TC_API_CAT_001" npm run test:ci
//
// Exit codes (the Jenkinsfile relies on them): 0 = all passed, 1 = some tests failed,
// 2 = could not run (app did not start, Cypress crashed, no specs found).

import { spawn, spawnSync } from "node:child_process";
import { createWriteStream, existsSync, mkdirSync, realpathSync } from "node:fs";
import { win32 } from "node:path";
import cypress from "cypress";
import { javaPath } from "./java.mjs";

// VS Code terminals can start in "c:\…". Cypress then finds no spec files when tags are used, so use the
// folder's real path ("C:\…").
process.chdir(realpathSync.native("."));

const BASE_URL = "http://localhost:8080";
const HEALTH_URL = `${BASE_URL}/api/health`;
const APP_DIR = "src/main";
const APP_LOG = "logs/app.log";
const START_TIMEOUT_MS = 180_000;

const layer = process.env.TEST_LAYER || "**"; // api | ui | ** (both)
const moduleName = process.env.TEST_MODULE || "**"; // category | plant | … | ** (all)
const tags = process.env.TEST_TAGS || "";
const browser = process.env.TEST_BROWSER || "electron";
const spec = `src/test/features/${layer}/${moduleName}/*.feature`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function appIsUp() {
  try {
    const response = await fetch(HEALTH_URL, { signal: AbortSignal.timeout(2_000) });
    return response.ok && (await response.json()).data?.status === "UP";
  } catch {
    return false;
  }
}

/** Starts the jar from src/main (it reads application.yml and ../../.env from there). */
function startApp() {
  mkdirSync("logs", { recursive: true });
  const log = createWriteStream(APP_LOG);
  const app = spawn(javaPath(), ["-jar", "qa-training-app.jar"], { cwd: APP_DIR, stdio: ["ignore", "pipe", "pipe"] });
  app.stdout.pipe(log);
  app.stderr.pipe(log);
  return app;
}

/**
 * On Windows `java` is often a launcher (…\Oracle\Java\javapath\java.exe) that starts the real JVM
 * as a child, so the whole process tree must be stopped, not only the process we spawned.
 */
function stopApp(app) {
  if (process.platform === "win32") {
    const taskkill = win32.join(process.env.SystemRoot ?? "C:/Windows", "System32", "taskkill.exe");
    spawnSync(taskkill, ["/pid", String(app.pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    app.kill("SIGTERM");
  }
}

async function waitForApp(app) {
  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (app.exitCode !== null) throw new Error(`App exited with code ${app.exitCode} – see ${APP_LOG}`);
    if (await appIsUp()) return;
    await sleep(2_000);
  }
  throw new Error(`App not UP at ${HEALTH_URL} after ${START_TIMEOUT_MS / 1000}s – see ${APP_LOG}`);
}

async function main() {
  if (!existsSync(".env") && !process.env.ADMIN_PASSWORD) {
    throw new Error("No .env file and no ADMIN_PASSWORD variable – see README (Jenkins: credentials).");
  }
  let app;
  if (await appIsUp()) {
    if (process.env.SPRING_DATASOURCE_URL) {
      throw new Error(`An app is already running at ${BASE_URL}. Stop it so CI can start the app with its own database.`);
    }
    console.log(`[ci] App already running at ${BASE_URL} – using it.`);
  } else {
    console.log(`[ci] Starting the app (log: ${APP_LOG}) …`);
    app = startApp();
  }
  try {
    if (app) await waitForApp(app);
    console.log(`[ci] App is UP. Running ${spec}${tags ? ` with tags ${tags}` : ""} in ${browser}.`);
    // `expose` is passed through to `cypress run --expose` (same as the npm scripts use).
    const result = await cypress.run({ spec, browser, ...(tags ? { expose: { tags } } : {}) });
    if (result.status === "failed") {
      console.error(`[ci] Cypress could not run: ${result.message}`);
      return 2;
    }
    if (result.totalTests === 0) {
      console.error(`[ci] No scenarios matched ${spec}${tags ? ` / ${tags}` : ""}.`);
      return 2;
    }
    console.log(`[ci] ${result.totalPassed} passed, ${result.totalFailed} failed, ${result.totalTests} total.`);
    return result.totalFailed > 0 ? 1 : 0;
  } finally {
    if (app && app.exitCode === null) {
      console.log("[ci] Stopping the app.");
      stopApp(app);
    }
  }
}

main().then(
  (code) => process.exit(code),
  (error) => {
    console.error(`[ci] ${error.message}`);
    process.exit(2);
  },
);
