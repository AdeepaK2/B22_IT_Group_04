// Area: CAT – Category Management (owner: Adeepa, 224110P).
// The original scenarios need empty lists. Concurrency checks remove only their own fixtures.

import { After, Before } from "@badeball/cypress-cucumber-preprocessor";
import { adminToken, loginAsAdmin } from "@support/common/auth";
import { purgeCategoryData } from "@support/category/categoryData";
import { categoryApi } from "@api/category/categoryApi";
import { plantApi } from "@api/plant/plantApi";
import { finishTracking, startTracking } from "@support/common/createdRecords";

function resetCategoryData(): void {
  loginAsAdmin().then((login) => purgeCategoryData(login.token));
}

Before({ tags: "@category and not @concurrency" }, resetCategoryData);

After({ tags: "@category and not @concurrency" }, resetCategoryData);

Before({ tags: "@category and @concurrency" }, startTracking);

// A failed step skips subsequent Cucumber steps, including After. Mocha's afterEach
// still runs when a regression assertion fails.
afterEach(() => {
  const records = finishTracking();
  if (!records || (!records.plants.length && !records.categories.length)) return;
  const check = (response: { status: number; body: { message: string } }) => {
    if (response.status !== 200) throw new Error(`Fixture cleanup: HTTP ${response.status} – ${response.body.message}`);
  };
  adminToken().then((token) => {
    for (const id of records.plants) plantApi.remove(token, id).then(check);
    // Remove the leaf before the middle even if the bug created a third level.
    for (const id of records.categories.reverse()) categoryApi.remove(token, id).then(check);
  });
});
