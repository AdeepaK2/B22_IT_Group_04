// Area: SAL – Sales Management (owner: Nethmal, 224065F).
// Every @sales scenario starts from, and leaves behind, a known state: no sales, plants or categories.
// The After hook runs even when the scenario fails, so no test depends on another test's leftovers.
// Reuses Category's purge (sales → plants → categories, in the order the app allows) instead of a copy.

import { After, Before } from "@badeball/cypress-cucumber-preprocessor";
import { purgeCategoryData } from "../category/categoryData";
import { loginAsAdmin } from "../common/auth";

function resetSalesData(): void {
  loginAsAdmin().then((login) => purgeCategoryData(login.token));
}

Before({ tags: "@sales" }, resetSalesData);

After({ tags: "@sales" }, resetSalesData);
