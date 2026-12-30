// Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
// Step definitions for features/api/catalog/catalog.feature (TC_API_PLANT_001 – 015).
// When steps call the API clients and alias the response; Then steps check it separately with assert.
// Expected values come from the feature file.

import { DataTable, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { BuyInformation, catalogApi, CatalogPlant } from "@api/catalog/catalogApi";
import { Purchase, purchaseApi } from "@api/catalog/purchaseApi";
import { ApiBody, MAX_PAGE_SIZE, PageOf } from "@api/common/apiClient";
import { categoryIdOf } from "@support/category/categoryData";
import { lastResponse, RESPONSE_ALIAS } from "@support/common/aliases";
import { clientToken } from "@support/common/auth";
import { plantIdOf } from "@support/plant/plantData";
import { salePayload } from "@support/sales/salesData";

// ---- helpers (assertions stay in this step layer) -------------------------------------------

/** Checks the 'data' of the last response, after checking that the request was reported as successful. */
function successfulData<T extends object>(check: (data: T) => void): void {
  lastResponse<ApiBody<T>>().then(({ body }) => {
    assert.strictEqual(body.success, true, "response 'success' flag");
    assert.isOk(body.data, "response 'data'");
    check(body.data as T);
  });
}

/** A Client purchase has the same body as an Admin sale (plantId, quantity), so it uses the same template. */
function buy(quantity: number, plant: string): void {
  clientToken().then((token) => {
    plantIdOf(plant)
      .then((plantId) => salePayload(plantId, quantity))
      .then((body) => purchaseApi.buy(token, body).as(RESPONSE_ALIAS));
  });
}

// ---- When ------------------------------------------------------------------------------------

When("a guest requests the default catalog page", () => {
  catalogApi.list().as(RESPONSE_ALIAS);
});

When("a guest requests catalog page {int}", (page: number) => {
  catalogApi.list({ page }).as(RESPONSE_ALIAS);
});

When("a guest requests all catalog plants on one page", () => {
  catalogApi.list({ size: MAX_PAGE_SIZE }).as(RESPONSE_ALIAS);
});

When("a guest searches the catalog for {string}", (search: string) => {
  catalogApi.list({ search }).as(RESPONSE_ALIAS);
});

When("a guest filters the catalog by category {string}", (category: string) => {
  categoryIdOf(category).then((categoryId) => catalogApi.list({ categoryId }).as(RESPONSE_ALIAS));
});

When("a guest sorts the catalog by {string} in {string} order", (sortBy: string, sortDir: string) => {
  catalogApi.list({ sortBy, sortDir }).as(RESPONSE_ALIAS);
});

When("a guest requests the catalog details of {string}", (plant: string) => {
  plantIdOf(plant).then((id) => catalogApi.getById(id).as(RESPONSE_ALIAS));
});

When("a guest requests the catalog details of plant ID {int}", (id: number) => {
  catalogApi.getById(id).as(RESPONSE_ALIAS);
});

When("a guest requests the buy information of {string}", (plant: string) => {
  plantIdOf(plant).then((id) => catalogApi.buyInfo(id).as(RESPONSE_ALIAS));
});

When("the client requests the buy information of {string}", (plant: string) => {
  clientToken().then((token) => {
    plantIdOf(plant).then((id) => catalogApi.buyInfo(id, token).as(RESPONSE_ALIAS));
  });
});

When("the client buys {int} of {string}", (quantity: number, plant: string) => {
  buy(quantity, plant);
});

When("the client tries to buy {int} of {string}", (quantity: number, plant: string) => {
  buy(quantity, plant);
});

When("the client requests their purchase history", () => {
  clientToken().then((token) => purchaseApi.list(token).as(RESPONSE_ALIAS));
});

// ---- Then: catalog ---------------------------------------------------------------------------

Then(
  "the catalog page should report page {int}, size {int} and {int} plants in total",
  (page: number, size: number, total: number) => {
    successfulData<PageOf<CatalogPlant>>((data) => {
      assert.strictEqual(data.page, page, "data.page");
      assert.strictEqual(data.size, size, "data.size");
      assert.strictEqual(data.totalElements, total, "data.totalElements");
    });
  },
);

/** | name | price | – every plant returned, in this order. */
Then("the catalog plants should be, in order:", (table: DataTable) => {
  const expected = table.hashes().map((row) => ({ name: row.name, price: Number(row.price) }));
  successfulData<PageOf<CatalogPlant>>((data) => {
    const actual = data.content.map(({ name, price }) => ({ name, price }));
    assert.deepEqual(actual, expected, "catalog plants in the order returned");
  });
});

/** | name | stock status | stock label | can buy | shown quantity | – an empty quantity must not be revealed. */
Then("the catalog should show this stock information:", (table: DataTable) => {
  successfulData<PageOf<CatalogPlant>>((data) => {
    table.hashes().forEach((row) => {
      const plant = data.content.find(({ name }) => name === row.name);
      const shownQuantity = row["shown quantity"] === "" ? null : Number(row["shown quantity"]);
      assert.isObject(plant, `catalog plant "${row.name}"`);
      assert.strictEqual(plant?.stockStatus, row["stock status"], `${row.name} stockStatus`);
      assert.strictEqual(plant?.stockLabel, row["stock label"], `${row.name} stockLabel`);
      assert.strictEqual(plant?.canBuy, row["can buy"] === "yes", `${row.name} canBuy`);
      assert.strictEqual(plant?.availableQuantity ?? null, shownQuantity, `${row.name} availableQuantity`);
    });
  });
});

Then(
  "the catalog details should be {string} in {string} at price {float}",
  (name: string, categoryPath: string, price: number) => {
    successfulData<CatalogPlant>((plant) => {
      plantIdOf(name).then((id) => assert.strictEqual(plant.id, id, "data.id"));
      assert.strictEqual(plant.name, name, "data.name");
      assert.strictEqual(plant.categoryPath, categoryPath, "data.categoryPath");
      assert.strictEqual(plant.price, price, "data.price");
    });
  },
);

// ---- Then: buying ----------------------------------------------------------------------------

Then(
  "the buy information should be {string} at unit price {float} with {int} in stock",
  (name: string, unitPrice: number, stock: number) => {
    successfulData<BuyInformation>((info) => {
      plantIdOf(name).then((id) => assert.strictEqual(info.plantId, id, "data.plantId"));
      assert.strictEqual(info.plantName, name, "data.plantName");
      assert.strictEqual(info.unitPrice, unitPrice, "data.unitPrice");
      assert.strictEqual(info.availableStock, stock, "data.availableStock");
      assert.strictEqual(info.outOfStock, stock === 0, "data.outOfStock");
    });
  },
);

Then(
  "the returned purchase should be {int} of {string} at unit price {float} and total {float}",
  (quantity: number, name: string, unitPrice: number, total: number) => {
    successfulData<Purchase>((purchase) => {
      assert.strictEqual(purchase.plantName, name, "data.plantName");
      assert.strictEqual(purchase.quantity, quantity, "data.quantity");
      assert.strictEqual(purchase.unitPrice, unitPrice, "data.unitPrice");
      assert.strictEqual(purchase.totalPrice, total, "data.totalPrice");
    });
  },
);

/** Follow-up GET: proves the stock was really changed (or left alone). */
Then("the buy information of {string} should show {int} in stock", (plant: string, stock: number) => {
  clientToken().then((token) => {
    plantIdOf(plant)
      .then((id) => catalogApi.buyInfo(id, token))
      .then((response) => {
        assert.strictEqual(response.status, 200, `HTTP status of the follow-up GET buy-info of "${plant}"`);
        assert.strictEqual(response.body.data?.availableStock, stock, `availableStock of "${plant}"`);
      });
  });
});

Then("the purchase history should report page {int} and size {int}", (page: number, size: number) => {
  successfulData<PageOf<Purchase>>((data) => {
    assert.strictEqual(data.page, page, "data.page");
    assert.strictEqual(data.size, size, "data.size");
  });
});

/** | plant | quantity | total | – every purchase returned, newest first. */
Then("the purchase history should be, newest first:", (table: DataTable) => {
  const expected = table
    .hashes()
    .map((row) => ({ plant: row.plant, quantity: Number(row.quantity), total: Number(row.total) }));
  successfulData<PageOf<Purchase>>((data) => {
    const actual = data.content.map((purchase) => ({
      plant: purchase.plantName,
      quantity: purchase.quantity,
      total: purchase.totalPrice,
    }));
    assert.deepEqual(actual, expected, "purchases in the order returned");
    const times = data.content.map((purchase) => Date.parse(purchase.purchaseDate));
    assert.deepEqual(times, [...times].sort((a, b) => b - a), "purchase dates, newest first");
  });
});
