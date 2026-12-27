import { defineConfig } from "cypress";
import createBundler from "@bahmutov/cypress-esbuild-preprocessor";
import { addCucumberPreprocessorPlugin } from "@badeball/cypress-cucumber-preprocessor";
import { createEsbuildPlugin } from "@badeball/cypress-cucumber-preprocessor/esbuild";
import { Status, type TestOrStepResult } from "allure-js-commons";
import { allureCypress } from "allure-cypress/reporter";
import cypressOnFix from "cypress-on-fix";
import { existsSync, rmSync } from "node:fs";
import { release, type } from "node:os";
import { CATEGORY_PATH, type CategoryPair } from "@api/category/categoryApi";
import { registerClientAuthTasks } from "@support/client-auth/clientAuthTasks";
import { registerSalesTasks } from "@support/sales/salesTasks";

const ALLURE_RESULTS = "allure-results";

// Cypress can attach the last yielded value (including login tokens) even to custom logs.
// Keep step names and assertions, but omit raw request and response objects from the report.
function omitCommandPayloads(result: TestOrStepResult): void {
  result.parameters = result.parameters.filter(({ name }) => name !== "Request" && name !== "Yielded");
  result.steps.forEach(omitCommandPayloads);
}

// Secrets live in the git-ignored .env (template: .env.example). Real environment
// variables (e.g. Jenkins credentials) are kept, not overwritten by the file.
if (existsSync(".env")) process.loadEnvFile(".env");

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}: copy .env.example to .env and fill it in.`);
  return value;
}

export default defineConfig({
  projectId: 'gs4zz8',
  e2e: {
    baseUrl: "http://localhost:8080",
    specPattern: "src/test/features/**/*.feature",
    supportFile: "src/test/support/e2e.ts",
    fixturesFolder: "src/test/resources",

    // Same window size everywhere (local, headless, Jenkins) so layouts never differ between runs.
    viewportWidth: 1280,
    viewportHeight: 800,

    // Adds "Run all specs" to the interactive runner (npm run cy:open) to run the whole suite at once.
    experimentalRunAllSpecs: true,

    // Public values – read in tests with Cypress.expose("adminUser")
    expose: {
      adminUser: "admin",
      clientUser: "user",
    },
    // Passwords (from .env) – read in tests with cy.env(["adminPass"]) (Cypress 16 removed Cypress.env())
    env: {
      adminPass: requiredEnv("ADMIN_PASSWORD"),
      clientPass: requiredEnv("CLIENT_PASSWORD"),
      testClientPass: process.env.TEST_CLIENT_PASSWORD,
    },

    async setupNodeEvents(cypressOn, config) {
      // Cypress keeps only the last handler per event; the Cucumber and Allure plugins both
      // need after:spec / after:run. cypress-on-fix lets every plugin's handler run.
      const on = cypressOnFix(cypressOn);
      await addCucumberPreprocessorPlugin(on, config);

      // Allure: one fresh result set per run (generate the report with npm run report).
      on("before:run", () => rmSync(ALLURE_RESULTS, { recursive: true, force: true }));
      allureCypress(on, config, {
        resultsDir: ALLURE_RESULTS,
        listeners: [{ beforeTestResultWrite: omitCommandPayloads }],
        environmentInfo: {
          "Base URL": config.baseUrl ?? "",
          Cypress: config.version,
          "Node.js": process.version,
          OS: `${type()} ${release()}`,
        },
        // A failed assertion is not automatically a product defect: the app, the test data, the expected
        // result or the test code may be wrong, so it needs triage. Any other error = test/environment problem.
        categories: [
          {
            name: "App not reachable",
            messageRegex: "(?s).*(ECONNREFUSED|could not verify that this server is running).*",
            matchedStatuses: [Status.BROKEN, Status.FAILED],
          },
          { name: "Assertion failures — requires triage", matchedStatuses: [Status.FAILED] },
          { name: "Test defects (test code or environment)", matchedStatuses: [Status.BROKEN] },
        ],
      });
      // cy.request commands run in sequence. Start both writes inside one Node task.
      on("task", {
        async "category:writeTogether"({ headers, writes }: CategoryPair) {
          const base = new URL(CATEGORY_PATH, config.baseUrl!);
          return Promise.all(
            writes.map(async ({ id, body }) => {
              const response = await fetch(id === undefined ? base : `${base}/${id}`, {
                method: id === undefined ? "POST" : "PUT",
                headers,
                body: JSON.stringify(body),
                signal: AbortSignal.timeout(config.responseTimeout),
              });
              return {
                status: response.status,
                contentType: response.headers.get("content-type"),
                body: await response.json(),
              };
            }),
          );
        },
      });
      on("file:preprocessor", createBundler({ plugins: [createEsbuildPlugin(config)] }));
      registerSalesTasks(on, config);
      registerClientAuthTasks(on);
      return config;
    },
  },
});
