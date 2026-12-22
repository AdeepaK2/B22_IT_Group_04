// Area: SAL – Sales Management (owner: Nethmal, 224065F).
// Every @sales scenario starts from, and leaves behind, a known state: no sales, plants or categories.
// Reuses Category's purge (sales → plants → categories, in the order the app allows) instead of a copy.

import { Before } from "@badeball/cypress-cucumber-preprocessor";
import { purgeCategoryData } from "@support/category/categoryData";
import { loginAsAdmin } from "@support/common/auth";

let cleanupToken: string | undefined;

Before({ tags: "@sales" }, () => {
  loginAsAdmin().then(({ token }) => {
    cleanupToken = token;
    purgeCategoryData(token);
  });
});

// Cucumber skips subsequent steps after a failed assertion. Mocha still calls afterEach.
afterEach(() => {
  const token = cleanupToken;
  cleanupToken = undefined;
  if (token) purgeCategoryData(token);
});
