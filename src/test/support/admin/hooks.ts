// Area: ADM – Admin Access, Dashboard & Users (owner: Lasitha, 224129G).
// Hooks for @admin scenarios: restores any deactivated test Client accounts back to ACTIVE after each
// scenario (even on failure), and purges sales/plants/categories for @cleanData Dashboard scenarios.

import { Before } from "@badeball/cypress-cucumber-preprocessor";
import { restoreTrackedUsers } from "@support/admin/adminUserData";
import { purgeCategoryData } from "@support/category/categoryData";
import { loginAsAdmin } from "@support/common/auth";

let cleanupToken: string | undefined;
let shouldPurgeCatalogData = false;

Before({ tags: "@admin" }, () => {
  shouldPurgeCatalogData = false;
  loginAsAdmin().then(({ token }) => {
    cleanupToken = token;
  });
});

Before({ tags: "@admin and @cleanData" }, () => {
  shouldPurgeCatalogData = true;
  loginAsAdmin().then(({ token }) => {
    cleanupToken = token;
    purgeCategoryData(token);
  });
});

// Cucumber skips remaining steps after a failed assertion; Mocha always runs afterEach.
afterEach(() => {
  const token = cleanupToken;
  const purge = shouldPurgeCatalogData;
  cleanupToken = undefined;
  shouldPurgeCatalogData = false;
  if (!token) return;
  restoreTrackedUsers(token);
  if (purge) purgeCategoryData(token);
});
