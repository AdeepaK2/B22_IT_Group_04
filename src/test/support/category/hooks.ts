// Area: CAT – Category Management (owner: Adeepa, 224110P).
// Every @category scenario starts from, and leaves behind, a known state: no sales, plants or categories.
// The After hook runs even when the scenario fails, so no test depends on another test's leftovers.

import { After, Before } from "@badeball/cypress-cucumber-preprocessor";
import { loginAsAdmin } from "../common/auth";
import { purgeCategoryData } from "./categoryData";

function resetCategoryData(): void {
  loginAsAdmin().then((login) => purgeCategoryData(login.token));
}

Before({ tags: "@category" }, resetCategoryData);

After({ tags: "@category" }, resetCategoryData);
