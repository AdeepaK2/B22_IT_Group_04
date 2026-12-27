// Area: SHARED (CI). `npm run jenkins` – runs a ready-to-use Jenkins for this repo on
// http://localhost:9090 (the app itself needs 8080). First start downloads Jenkins and its plugins.
//
// Everything is configured from ci/jenkins/ (Configuration as Code): login, credentials, the Allure
// tool and the multibranch job. Secrets are read by Jenkins straight from the repo-root .env file
// (never put into Jenkins' environment, so builds cannot see them except through credentials).
// Stop Jenkins with Ctrl+C. Jenkins data lives in ~/.jenkins-b22 (override with JENKINS_HOME).

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { parseEnv } from "node:util";
import { javaPath } from "./java.mjs";

const JENKINS_VERSION = "2.580.3"; // LTS
const PLUGIN_MANAGER_VERSION = "2.17.0";
const PORT = 9090;
const LISTEN = process.env.JENKINS_LISTEN || "127.0.0.1"; // 0.0.0.0 = reachable from your network
<<<<<<< HEAD
const REQUIRED = ["JENKINS_ADMIN_PASSWORD", "DB_USERNAME", "DB_PASSWORD", "JWT_SECRET", "ADMIN_PASSWORD", "CLIENT_PASSWORD", "CATALOG_CLIENT_PASSWORD"];
=======
const REQUIRED = [
  "JENKINS_ADMIN_PASSWORD", "DB_USERNAME", "DB_PASSWORD", "JWT_SECRET", "ADMIN_PASSWORD", "CLIENT_PASSWORD",
  "TEST_CLIENT_PASSWORD",
];
>>>>>>> origin/main

const repo = resolve(".");
const envFile = join(repo, ".env");
const jenkinsHome = resolve(process.env.JENKINS_HOME || join(homedir(), ".jenkins-b22"));
const tools = join(jenkinsHome, "b22-tools");
const war = join(tools, `jenkins-${JENKINS_VERSION}.war`);
const pluginManager = join(tools, `jenkins-plugin-manager-${PLUGIN_MANAGER_VERSION}.jar`);
const pluginFile = join(repo, "ci", "jenkins", "plugins.txt");

const sha256 = (data) => createHash("sha256").update(data).digest("hex");

/** Downloads a file once and checks it against the published SHA-256. */
async function download(url, target) {
  if (existsSync(target)) return;
  console.log(`[jenkins] Downloading ${url}`);
  const fetchOk = async (u) => {
    const response = await fetch(u);
    if (!response.ok) throw new Error(`Download failed: HTTP ${response.status} for ${u}`);
    return response;
  };
  const data = Buffer.from(await (await fetchOk(url)).arrayBuffer());
  const expected = (await (await fetchOk(`${url}.sha256`)).text()).trim().split(/\s+/)[0];
  if (sha256(data) !== expected) throw new Error(`Checksum mismatch for ${url}`);
  writeFileSync(target, data);
}

function checkEnvFile() {
  if (!existsSync(envFile)) throw new Error("No .env in the repo root – copy .env.example to .env and fill it in.");
  const values = parseEnv(readFileSync(envFile, "utf8"));
  const missing = REQUIRED.filter((name) => !values[name]);
  if (missing.length) throw new Error(`.env is missing: ${missing.join(", ")} (see .env.example).`);
}

/** Uses the Allure command line from node_modules (same version as `npm run report`). */
function installAllure() {
  const source = join(repo, "node_modules", "allure-commandline", "dist");
  if (!existsSync(source)) throw new Error("Allure not found – run npm install first.");
  const { version } = JSON.parse(readFileSync(join(repo, "node_modules", "allure-commandline", "package.json"), "utf8"));
  const target = join(tools, `allure-${version}`);
  if (!existsSync(target)) cpSync(source, target, { recursive: true });
  return target;
}

/** Installs the plugins in ci/jenkins/plugins.txt, only when that list changed. */
function installPlugins() {
  const list = readFileSync(pluginFile);
  const stamp = join(tools, "plugins.sha256");
  if (existsSync(stamp) && readFileSync(stamp, "utf8") === sha256(list)) return;
  console.log("[jenkins] Installing plugins (first start takes a few minutes) …");
  const result = spawnSync(
    javaPath(),
    ["-jar", pluginManager, "--war", war, "--plugin-download-directory", join(jenkinsHome, "plugins"),
      "--plugin-file", pluginFile],
    { stdio: "inherit" },
  );
  if (result.status !== 0) throw new Error("Plugin installation failed.");
  writeFileSync(stamp, sha256(list));
}

async function main() {
  checkEnvFile();
  mkdirSync(tools, { recursive: true });
  await download(`https://get.jenkins.io/war-stable/${JENKINS_VERSION}/jenkins.war`, war);
  await download(
    `https://github.com/jenkinsci/plugin-installation-manager-tool/releases/download/${PLUGIN_MANAGER_VERSION}/jenkins-plugin-manager-${PLUGIN_MANAGER_VERSION}.jar`,
    pluginManager,
  );
  installPlugins();
  const allureHome = installAllure();

  console.log(`[jenkins] Starting Jenkins on http://localhost:${PORT} (user: admin, password: JENKINS_ADMIN_PASSWORD in .env)`);
  const jenkins = spawn(
    javaPath(),
    ["-Djenkins.install.runSetupWizard=false", "-jar", war, `--httpPort=${PORT}`, `--httpListenAddress=${LISTEN}`],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        JENKINS_HOME: jenkinsHome,
        CASC_JENKINS_CONFIG: join(repo, "ci", "jenkins", "jenkins.yaml"),
        SECRETS_FILE: envFile, // Configuration as Code reads ${NAME} secrets from this properties file
        ALLURE_HOME: allureHome,
        JENKINS_URL: `http://localhost:${PORT}/`,
      },
    },
  );
  jenkins.on("exit", (code) => process.exit(code ?? 0));
}

main().catch((error) => {
  console.error(`[jenkins] ${error.message}`);
  process.exit(1);
});
