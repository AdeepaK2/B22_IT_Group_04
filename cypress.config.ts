import { defineConfig } from "cypress";
import createBundler from "@bahmutov/cypress-esbuild-preprocessor";
import { addCucumberPreprocessorPlugin } from "@badeball/cypress-cucumber-preprocessor";
import { createEsbuildPlugin } from "@badeball/cypress-cucumber-preprocessor/esbuild";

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
      adminPass: "Admin@123",
      clientPass: "User@123",
    },

    async setupNodeEvents(on, config) {
      await addCucumberPreprocessorPlugin(on, config);
      on("file:preprocessor", createBundler({ plugins: [createEsbuildPlugin(config)] }));
      return config;
    },
  },
});
