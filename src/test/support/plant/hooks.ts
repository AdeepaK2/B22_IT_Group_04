// Area: PLT – Plant Management (owner: Prakasan.R, 224152U).
// Every @plant scenario starts from, and leaves behind, a known state: no sales, plants or categories.
// So each scenario creates its own data and runs on its own, in any order.

import { After, Before } from "@badeball/cypress-cucumber-preprocessor";
import { purgeCategoryData } from "@support/category/categoryData";
import { loginAsAdmin } from "@support/common/auth";

function resetPlantData(): void {
  loginAsAdmin().then((login) => purgeCategoryData(login.token));
}

Before({ tags: "@plant" }, resetPlantData);

After({ tags: "@plant" }, resetPlantData);
