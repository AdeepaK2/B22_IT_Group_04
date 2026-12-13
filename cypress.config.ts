import { defineConfig } from "cypress";
import { existsSync, readFileSync } from "fs";
import path from "path";
import createBundler from "@bahmutov/cypress-esbuild-preprocessor";
import { addCucumberPreprocessorPlugin } from "@badeball/cypress-cucumber-preprocessor";
import { createEsbuildPlugin } from "@badeball/cypress-cucumber-preprocessor/esbuild";
import { registerSalesTasks } from "./src/test/support/sales/salesTasks";

/**
 * Reads KEY=value lines from the repo-root .env (git-ignored, template: .env.example) into process.env.
 * Variables that are already set win, so Jenkins credentials are never overridden by a file.
 */
function loadDotEnv(file: string): void {
  if (!existsSync(file)) {
    return;
  }
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^(["'])(.*)\1$/, "$2");
    }
  }
}

loadDotEnv(path.resolve(__dirname, ".env"));

export default defineConfig({
  e2e: {
    baseUrl: "http://localhost:8080",
    specPattern: "src/test/features/**/*.feature",
    supportFile: "src/test/support/e2e.ts",
    fixturesFolder: "src/test/resources",

    // Same window size everywhere (local, headless, Jenkins) so layouts never differ between runs.
    viewportWidth: 1280,
    viewportHeight: 800,

    // Public values – read in tests with Cypress.expose("adminUser")
    expose: {
      adminUser: "admin",
      clientUser: "user",
    },
    // Passwords – read in tests with cy.env(["adminPass"]) (Cypress 16 removed Cypress.env())
    env: {
      adminPass: process.env.ADMIN_PASSWORD || "Admin@123",
      clientPass: process.env.CLIENT_PASSWORD || "User@123",
    },

    async setupNodeEvents(on, config) {
      await addCucumberPreprocessorPlugin(on, config);
      on("file:preprocessor", createBundler({ plugins: [createEsbuildPlugin(config)] }));
      // Sales (224065F): dated sale fixtures in the test database and simultaneous requests.
      registerSalesTasks(on, config);
      return config;
    },
  },
});
