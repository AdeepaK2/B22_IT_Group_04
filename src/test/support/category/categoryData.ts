// Area: CAT – Category Management (owner: Adeepa, 224110P).
// Test-data helpers for Category preconditions: build payloads from the JSON template, create
// categories and bring the data back to a known state (the app has no /api/test/reset).

import { categoryApi, Category, CategoryRequest } from "@api/category/categoryApi";
import { ApiResponse, MAX_PAGE_SIZE, PageOf } from "@api/common/apiClient";
import { categoryIdAlias } from "@support/common/aliases";
import { recordCreated } from "@support/common/createdRecords";
import { deleteAllPlants } from "@support/plant/plantData";
import { deleteAllSales } from "@support/sales/salesData";

const CATEGORY_PAYLOAD = "payloads/category/category.json";

/** Reads the request template and fills in only the values this request needs. */
export function categoryPayload(name: string, parentId: number | null): Cypress.Chainable<CategoryRequest> {
  return cy.fixture<CategoryRequest>(CATEGORY_PAYLOAD).then((template) => ({ ...template, name, parentId }));
}

/** The real ID of a category created earlier in this scenario. */
export function categoryIdOf(name: string): Cypress.Chainable<number> {
  return cy.get<number>(`@${categoryIdAlias(name)}`);
}

function parentIdOf(parentName: string): Cypress.Chainable<number | null> {
  if (!parentName) {
    return cy.wrap<number | null>(null, { log: false });
  }
  return categoryIdOf(parentName).then((id) => cy.wrap<number | null>(id, { log: false }));
}

/** Creates a category through the API and remembers its ID under the category's name. */
export function createCategory(token: string, name: string, parentName: string): void {
  parentIdOf(parentName)
    .then((parentId) => categoryPayload(name, parentId))
    .then((body) => categoryApi.create(token, body))
    .then((response) => {
      if (response.status !== 201 || !response.body.data) {
        throw new Error(
          `Precondition failed: could not create category "${name}" (parent "${parentName || "none"}"): ` +
            `HTTP ${response.status} – ${JSON.stringify(response.body)}`,
        );
      }
      recordCreated("categories", response.body.data.id);
      cy.wrap(response.body.data.id, { log: false }).as(categoryIdAlias(name));
    });
}

function ensureDeleted(category: Category, response: ApiResponse<never>): void {
  if (response.status !== 200) {
    throw new Error(
      `Clean-up failed: could not delete category "${category.name}" (id ${category.id}): ` +
        `HTTP ${response.status} – ${response.body.message}`,
    );
  }
}

/** Deletes every category: sub-categories first (a main category with children cannot be deleted). */
function deleteAllCategories(token: string): void {
  categoryApi
    .list(token, { size: MAX_PAGE_SIZE, sortBy: "parent", sortDir: "desc" })
    .then((response: ApiResponse<PageOf<Category>>) => {
      if (response.status !== 200 || !response.body.data) {
        throw new Error(`Clean-up failed: could not list categories: HTTP ${response.status}`);
      }
      const categories = response.body.data.content;
      if (categories.length === 0) {
        return;
      }
      const subCategories = categories.filter((category) => category.parentId !== null);
      const toDelete = subCategories.length > 0 ? subCategories : categories;
      toDelete.forEach((category) => {
        categoryApi.remove(token, category.id).then((deleted) => ensureDeleted(category, deleted));
      });
      deleteAllCategories(token);
    });
}

/**
 * Known starting state for every @category scenario: no sales, no plants and no categories.
 * Order matters: a plant with sales cannot be deleted, and a category with plants cannot be deleted.
 */
export function purgeCategoryData(token: string): void {
  deleteAllSales(token);
  deleteAllPlants(token);
  deleteAllCategories(token);
}
