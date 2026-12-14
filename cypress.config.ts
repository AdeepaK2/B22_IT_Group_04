import { defineConfig } from "cypress";
import createBundler from "@bahmutov/cypress-esbuild-preprocessor";
import { addCucumberPreprocessorPlugin } from "@badeball/cypress-cucumber-preprocessor";
import { createEsbuildPlugin } from "@badeball/cypress-cucumber-preprocessor/esbuild";
import { existsSync } from "node:fs";
import { CATEGORY_PATH, type CategoryPair } from "./src/test/api/category/categoryApi";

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
    },

    async setupNodeEvents(on, config) {
      await addCucumberPreprocessorPlugin(on, config);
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
              return { status: response.status, body: await response.json() };
            }),
          );
        },
      });
      on("file:preprocessor", createBundler({ plugins: [createEsbuildPlugin(config)] }));
      return config;
    },
  },
});
