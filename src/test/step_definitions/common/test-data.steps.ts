// Area: SHARED (all modules). Data preconditions created through the API, written once.
// Any module that needs categories or plants reuses these steps instead of writing its own.

import { DataTable, Given } from "@badeball/cypress-cucumber-preprocessor";
import { adminToken } from "../../support/common/auth";
import { categoryIdOf, createCategory } from "../../support/category/categoryData";
import { createPlant } from "../../support/plant/plantData";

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
