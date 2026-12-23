// Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
// Catalog scenarios start and end with clean test data; every scenario creates its own fixtures.

import { After, Before } from "@badeball/cypress-cucumber-preprocessor";
import { purgeCategoryData } from "@support/category/categoryData";
import { loginAsAdmin } from "@support/common/auth";

function resetCatalogData(): void {
  loginAsAdmin().then((login) => purgeCategoryData(login.token));
}

Before({ tags: "@catalog" }, resetCatalogData);
After({ tags: "@catalog" }, resetCatalogData);
