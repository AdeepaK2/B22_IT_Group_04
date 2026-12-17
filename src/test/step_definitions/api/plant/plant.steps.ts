// Area: PLT – Plant Management (owner: Prakasan.R, 224152U).
// Step definitions for features/api/plant/plant.feature. Steps call the API client and assert here.

import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { ApiBody, MAX_PAGE_SIZE, PageOf } from "../../../api/common/apiClient";
import { Plant, plantApi, PlantListQuery, PlantRequest } from "../../../api/plant/plantApi";
import { salesApi } from "../../../api/sales/salesApi";
import { categoryIdOf } from "../../../support/category/categoryData";
import { lastResponse, RESPONSE_ALIAS } from "../../../support/common/aliases";
import { adminToken, clientToken } from "../../../support/common/auth";
import { PLANT_PAYLOAD, plantIdOf } from "../../../support/plant/plantData";

const PRICE_PLACEHOLDER = "__PRICE__";

/** Builds the JSON body from the template, writing the price exactly as typed (e.g. 10000.00). */
function plantBody(name: string, categoryId: number, price: string, quantity: number): Cypress.Chainable<string> {
  return cy
    .fixture<PlantRequest>(PLANT_PAYLOAD)
    .then((template) =>
      JSON.stringify({ ...template, name, categoryId, price: PRICE_PLACEHOLDER, quantity }).replace(
        `"${PRICE_PLACEHOLDER}"`,
        price,
      ),
    );
}

function createViaApi(token: string, name: string, category: string, price: string, quantity: number): void {
  categoryIdOf(category)
    .then((categoryId) => plantBody(name, categoryId, price, quantity))
    .then((body) => plantApi.create(token, body).as(RESPONSE_ALIAS));
}

function assertPlant(
  plant: Plant | undefined,
  label: string,
  name: string,
  category: string,
  price: string,
  quantity: number,
): void {
  assert.isOk(plant, label);
  categoryIdOf(category).then((categoryId) => {
    assert.strictEqual(plant?.name, name, `${label} name`);
    assert.strictEqual(plant?.categoryId, categoryId, `${label} categoryId`);
    assert.strictEqual(plant?.price, Number(price), `${label} price`);
    assert.strictEqual(plant?.quantity, quantity, `${label} quantity`);
  });
}

function fetchPlant(name: string) {
  return adminToken().then((token) => plantIdOf(name).then((id) => plantApi.getById(token, id)));
}

// ---- Given -----------------------------------------------------------------------------------

Given("plant {string} has been sold once", (name: string) => {
  adminToken().then((token) => {
    plantIdOf(name)
      .then((plantId) => salesApi.create(token, { plantId, quantity: 1 }))
      .then((response) => {
        if (response.status !== 201) {
          throw new Error(`Precondition failed: could not sell "${name}": HTTP ${response.status}`);
        }
      });
  });
});

// ---- When ------------------------------------------------------------------------------------

When(
  "the admin creates a plant via API named {string} in category {string} with price {word} and quantity {int}",
  (name: string, category: string, price: string, quantity: number) => {
    adminToken().then((token) => createViaApi(token, name, category, price, quantity));
  },
);

When(
  "the client tries to create a plant named {string} in category {string} with price {word} and quantity {int}",
  (name: string, category: string, price: string, quantity: number) => {
    clientToken().then((token) => createViaApi(token, name, category, price, quantity));
  },
);

When("the admin updates plant {string} via API with price {word} and quantity {int}", (name: string, price: string, quantity: number) => {
  adminToken().then((token) => {
    plantIdOf(name).then((id) => {
      plantApi.getById(token, id).then((found) => {
        if (found.status !== 200 || !found.body.data) {
          throw new Error(`Precondition failed: could not read plant "${name}" before the update: HTTP ${found.status}`);
        }
        plantBody(name, found.body.data.categoryId, price, quantity).then((body) =>
          plantApi.update(token, id, body).as(RESPONSE_ALIAS),
        );
      });
    });
  });
});

When("the admin deletes plant {string} via API", (name: string) => {
  adminToken().then((token) => {
    plantIdOf(name).then((id) => plantApi.remove(token, id).as(RESPONSE_ALIAS));
  });
});

When(
  "the admin lists plants searching {string} sorted by {string} in {string} order",
  (search: string, sortBy: PlantListQuery["sortBy"], sortDir: PlantListQuery["sortDir"]) => {
    adminToken().then((token) => plantApi.list(token, { search, sortBy, sortDir }).as(RESPONSE_ALIAS));
  },
);

When(
  "the admin lists plants page {int} with {int} per page sorted by {string} in {string} order",
  (page: number, size: number, sortBy: PlantListQuery["sortBy"], sortDir: PlantListQuery["sortDir"]) => {
    adminToken().then((token) => plantApi.list(token, { page, size, sortBy, sortDir }).as(RESPONSE_ALIAS));
  },
);

When("a guest requests the Admin plant list without a token", () => {
  plantApi.list(undefined).as(RESPONSE_ALIAS);
});

// ---- Then ------------------------------------------------------------------------------------

Then(
  "the returned plant should be {string} in category {string} with price {word} and quantity {int}",
  (name: string, category: string, price: string, quantity: number) => {
    lastResponse<ApiBody<Plant>>().then((response) => {
      assertPlant(response.body.data, "returned plant", name, category, price, quantity);
    });
  },
);

/** Reads the plant back with GET, because a success message alone does not prove it was saved. */
Then(
  "the saved plant should be {string} in category {string} with price {word} and quantity {int}",
  (name: string, category: string, price: string, quantity: number) => {
    adminToken().then((token) => {
      lastResponse<ApiBody<Plant>>().then((created) => {
        assert.isOk(created.body.data, "plant returned by the request, needed for the follow-up GET");
        plantApi.getById(token, created.body.data!.id).then((response) => {
          assert.strictEqual(response.status, 200, "HTTP status of follow-up GET");
          assert.strictEqual(response.body.success, true, "follow-up GET 'success' flag");
          assertPlant(response.body.data, "saved plant", name, category, price, quantity);
        });
      });
    });
  },
);

Then("the returned plant should be flagged as low stock", () => {
  lastResponse<ApiBody<Plant>>().then((response) => {
    assert.strictEqual(response.body.data?.lowStock, true, "data.lowStock");
  });
});

Then("the listed plants should be, in order:", (table: DataTable) => {
  const expected = table.hashes().map((row) => ({ name: row.name, price: Number(row.price) }));
  lastResponse<ApiBody<PageOf<Plant>>>().then((response) => {
    assert.strictEqual(response.body.success, true, "response 'success' flag");
    const actual = response.body.data?.content.map(({ name, price }) => ({ name, price }));
    assert.deepEqual(actual, expected, "plants in the order returned");
  });
});

Then("exactly {int} plant named {string} should exist", (count: number, name: string) => {
  adminToken().then((token) => {
    plantApi.list(token, { size: MAX_PAGE_SIZE }).then((response) => {
      assert.strictEqual(response.status, 200, "HTTP status of the plant list used for the count");
      const matches = response.body.data!.content.filter(
        (plant) => plant.name.toLowerCase() === name.toLowerCase(),
      );
      assert.lengthOf(matches, count, `plants named "${name}" (any letter case)`);
    });
  });
});

Then("fetching plant {string} should return status {int}", (name: string, status: number) => {
  fetchPlant(name).then((response) => {
    assert.strictEqual(response.status, status, `HTTP status of GET for plant "${name}"`);
  });
});

Then("fetching plant {string} should fail with message {string}", (name: string, message: string) => {
  fetchPlant(name).then((response) => {
    assert.strictEqual(response.body.success, false, "response 'success' flag");
    assert.strictEqual(response.body.message, message, "response 'message'");
  });
});
