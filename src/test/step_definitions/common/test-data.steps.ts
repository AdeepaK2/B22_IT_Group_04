// Area: SHARED (all modules). Data preconditions created through the API, written once, and the
// matching stock check. Any module that needs categories, plants or sales reuses these steps
// instead of writing its own.

import { DataTable, Given, Then } from "@badeball/cypress-cucumber-preprocessor";
import { mediaType } from "../../api/common/apiClient";
import { plantApi } from "../../api/plant/plantApi";
import { adminToken } from "../../support/common/auth";
import { categoryIdOf, createCategory } from "../../support/category/categoryData";
import { createPlant, plantIdOf, setPlantStock } from "../../support/plant/plantData";
import { ADMIN_CUSTOMER, createSale, SaleRow } from "../../support/sales/salesData";

/**
 * | name    | parent |
 * | Indoor  |        |   <- empty parent = main category
 * | Cactus  | Indoor |
 * Rows are created in order, so a parent must be listed before its sub-categories.
 */
Given("the following categories exist:", (table: DataTable) => {
  adminToken().then((token) => {
    table.hashes().forEach((row) => createCategory(token, row.name, row.parent));
  });
});

Given("plant {string} belongs to category {string}", (plantName: string, categoryName: string) => {
  adminToken().then((token) => {
    categoryIdOf(categoryName).then((categoryId) => createPlant(token, plantName, categoryId));
  });
});

/**
 * Added by 224065F (Sales).
 * | name        | category | price | quantity |
 * | Snake Plant | Palms    | 7.25  | 5        |   <- category = a sub-category created earlier in the scenario
 * Rows are created in order.
 */
Given("the following plants exist:", (table: DataTable) => {
  adminToken().then((token) => {
    table.hashes().forEach((row) => {
      categoryIdOf(row.category).then((categoryId) =>
        createPlant(token, row.name, categoryId, { price: Number(row.price), quantity: Number(row.quantity) }),
      );
    });
  });
});

/** Added by 224065F (Sales). Sets the stock of a plant created earlier in the scenario. */
Given("plant {string} has stock {int}", (plantName: string, quantity: number) => {
  adminToken().then((token) => setPlantStock(token, plantName, quantity));
});

/**
 * Added by 224065F (Sales). Rows are created in order, so the last row is the newest sale.
 * | sale | plant       | quantity | customer | sold at              |
 * | S1   | Snake Plant | 1        | Admin    | 2026-11-15T23:59:59Z |
 * | S2   | Monstera    | 2        | qa_buyer |                      |
 * customer: "Admin" = sale made in the Admin App; any other value = purchase by that Client.
 * sale (a name later steps use, default = plant name) and sold at (UTC instant) are optional columns.
 */
Given("the following sales exist, oldest first:", (table: DataTable) => {
  adminToken().then((token) => {
    table.hashes().forEach((row) => createSale(token, row as unknown as SaleRow));
  });
});

/** Added by 224065F (Sales). Creates Admin sales "#1" (oldest) to "#<count>" (newest) of one unit each. */
Given(
  "{int} Admin sales of one {string} each exist, numbered from #1 as the oldest",
  (count: number, plantName: string) => {
    adminToken().then((token) => {
      for (let number = 1; number <= count; number++) {
        createSale(token, { sale: `#${number}`, plant: plantName, quantity: "1", customer: ADMIN_CUSTOMER });
      }
    });
  },
);

export function stockOf(token: string, plant: string): Cypress.Chainable<number> {
  return plantIdOf(plant)
    .then((id) => plantApi.getById(token, id))
    .then((response) => {
      assert.strictEqual(response.status, 200, `HTTP status of GET for plant "${plant}"`);
      assert.strictEqual(mediaType(response.headers["content-type"]), "application/json", "plant GET Content-Type");
      assert.isTrue(response.body.success, "plant GET success");
      assert.isNumber(response.body.data?.quantity, "plant quantity");
      return response.body.data!.quantity;
    });
}

Then("plant {string} should have stock {int}", (plantName: string, expectedStock: number) => {
  adminToken()
    .then((token) => stockOf(token, plantName))
    .then((stock) => assert.strictEqual(stock, expectedStock, `stock of plant "${plantName}"`));
});
