// Area: CAT – Category Management (owner: Adeepa, 224110P).
// Step definitions for features/api/category/category.feature (TC_API_CAT_001 – 015).
// When steps call the API client and alias the response; Then steps assert the exact SRS values.
// Lecturer rule: no built-in/chained assertions on the request – capture the response, then validate
// it separately with assert (Cypress equivalent of JUnit assertEquals).

import { DataTable, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { categoryApi, Category } from "../../../api/category/categoryApi";
import { ApiBody, ApiResponse, MAX_PAGE_SIZE, mediaType, PageOf } from "../../../api/common/apiClient";
import { lastResponse, RESPONSE_ALIAS } from "../../../support/common/aliases";
import { adminToken, clientToken } from "../../../support/common/auth";
import { categoryIdOf, categoryPayload } from "../../../support/category/categoryData";

// ---- helpers (assertions stay in this step layer) -------------------------------------------

function assertJsonContentType(response: ApiResponse, label: string): void {
  assert.strictEqual(mediaType(response.headers["content-type"]), "application/json", `${label} Content-Type`);
}

function assertCategory(actual: Category | undefined, label: string, name: string, parentId: number | null): void {
  assert.isObject(actual, label);
  assert.isNumber(actual?.id, `${label} id`);
  assert.strictEqual(actual?.name, name, `${label} name`);
  assert.strictEqual(actual?.parentId, parentId, `${label} parentId`);
}

function assertCategoryWithParent(actual: Category | undefined, label: string, name: string, parentName: string): void {
  categoryIdOf(parentName).then((parentId) => {
    assertCategory(actual, label, name, parentId);
    assert.strictEqual(actual?.parentName, parentName, `${label} parentName`);
  });
}

/** Follow-up GET: proves the change was saved, not just echoed back. */
function fetchCategory(id: number): Cypress.Chainable<Category> {
  return adminToken()
    .then((token) => categoryApi.getById(token, id))
    .then((response) => {
      assert.strictEqual(response.status, 200, `HTTP status of follow-up GET /api/admin/categories/${id}`);
      assertJsonContentType(response, "follow-up GET");
      assert.strictEqual(response.body.success, true, "follow-up GET 'success' flag");
      assert.strictEqual(response.body.data?.id, id, "follow-up GET data.id");
      return response.body.data as Category;
    });
}

function createdCategoryId(): Cypress.Chainable<number> {
  return lastResponse<ApiBody<Category>>().then((response) => {
    assert.isNumber(response.body.data?.id, "ID returned by the create request");
    return response.body.data?.id as number;
  });
}

function categoriesMatching(search: string): Cypress.Chainable<Category[]> {
  return adminToken()
    .then((token) => categoryApi.list(token, { search, size: MAX_PAGE_SIZE }))
    .then((response) => {
      assert.strictEqual(response.status, 200, `HTTP status of GET /api/admin/categories?search=${search}`);
      assertJsonContentType(response, "list");
      assert.strictEqual(response.body.success, true, "list 'success' flag");
      const page = response.body.data as PageOf<Category>;
      // All matching records fit on this one page, so no page is left uninspected.
      assert.strictEqual(page.totalElements, page.content.length, "matching categories beyond the first page");
      return page.content.filter((category) => category.name.toLowerCase() === search.toLowerCase());
    });
}

// ---- When ------------------------------------------------------------------------------------

When("the admin creates a category named {string} with no parent", (name: string) => {
  adminToken().then((token) => {
    categoryPayload(name, null).then((body) => categoryApi.create(token, body).as(RESPONSE_ALIAS));
  });
});

When("the admin creates a category named {string} under {string}", (name: string, parentName: string) => {
  adminToken().then((token) => {
    categoryIdOf(parentName)
      .then((parentId) => categoryPayload(name, parentId))
      .then((body) => categoryApi.create(token, body).as(RESPONSE_ALIAS));
  });
});

When("the client tries to create a category named {string} with no parent", (name: string) => {
  clientToken().then((token) => {
    categoryPayload(name, null).then((body) => categoryApi.create(token, body).as(RESPONSE_ALIAS));
  });
});

When(
  "the admin updates category {string} with name {string} and parent {string}",
  (category: string, newName: string, parentName: string) => {
    adminToken().then((token) => {
      categoryIdOf(category).then((id) => {
        categoryIdOf(parentName)
          .then((parentId) => categoryPayload(newName, parentId))
          .then((body) => categoryApi.update(token, id, body).as(RESPONSE_ALIAS));
      });
    });
  },
);

When("the admin deletes category {string}", (category: string) => {
  adminToken().then((token) => {
    categoryIdOf(category).then((id) => categoryApi.remove(token, id).as(RESPONSE_ALIAS));
  });
});

When("the admin lists categories sorted by {string} in {string} order", (sortBy: string, sortDir: string) => {
  adminToken().then((token) => categoryApi.list(token, { sortBy, sortDir }).as(RESPONSE_ALIAS));
});

When("the admin requests main categories excluding {string}", (excluded: string) => {
  adminToken().then((token) => {
    categoryIdOf(excluded).then((id) => categoryApi.mainCategories(token, id).as(RESPONSE_ALIAS));
  });
});

// ---- Then ------------------------------------------------------------------------------------

Then("the returned category should have name {string} and no parent", (name: string) => {
  lastResponse<ApiBody<Category>>().then((response) => {
    assertCategory(response.body.data, "returned category", name, null);
  });
});

Then("the returned category should have name {string} and parent {string}", (name: string, parentName: string) => {
  lastResponse<ApiBody<Category>>().then((response) => {
    assertCategoryWithParent(response.body.data, "returned category", name, parentName);
  });
});

Then("the saved category should have name {string} and no parent", (name: string) => {
  createdCategoryId()
    .then((id) => fetchCategory(id))
    .then((saved) => assertCategory(saved, "saved category", name, null));
});

Then("the saved category should have name {string} and parent {string}", (name: string, parentName: string) => {
  createdCategoryId()
    .then((id) => fetchCategory(id))
    .then((saved) => assertCategoryWithParent(saved, "saved category", name, parentName));
});

Then("category {string} should have name {string} and no parent", (category: string, name: string) => {
  categoryIdOf(category)
    .then((id) => fetchCategory(id))
    .then((saved) => assertCategory(saved, `category "${category}"`, name, null));
});

Then(
  "category {string} should have name {string} and parent {string}",
  (category: string, name: string, parentName: string) => {
    categoryIdOf(category)
      .then((id) => fetchCategory(id))
      .then((saved) => assertCategoryWithParent(saved, `category "${category}"`, name, parentName));
  },
);

Then(
  "fetching category {string} should return status {int} with message {string}",
  (category: string, expectedStatus: number, expectedMessage: string) => {
    adminToken().then((token) => {
      categoryIdOf(category)
        .then((id) => categoryApi.getById(token, id))
        .then((response) => {
          assert.strictEqual(response.status, expectedStatus, `HTTP status of GET for category "${category}"`);
          assertJsonContentType(response, `GET for category "${category}"`);
          assert.strictEqual(response.body.success, false, "response 'success' flag");
          assert.strictEqual(response.body.message, expectedMessage, "response 'message'");
        });
    });
  },
);

Then("no category named {string} should exist", (name: string) => {
  categoriesMatching(name).then((matches) => {
    assert.lengthOf(matches, 0, `categories named "${name}" (any letter case)`);
  });
});

Then("exactly one main category named {string} should exist, ignoring letter case", (name: string) => {
  categoriesMatching(name).then((matches) => {
    const mainCategories = matches.filter((category) => category.parentId === null);
    assert.lengthOf(mainCategories, 1, `main categories named "${name}" (any letter case)`);
    assert.strictEqual(mainCategories[0].name, name, "stored name of the existing main category");
    categoryIdOf(name).then((id) => {
      assert.strictEqual(mainCategories[0].id, id, "ID of the existing main category");
    });
  });
});

Then("the listed category names should be, in order:", (table: DataTable) => {
  const expectedNames = table.hashes().map((row) => row.name);
  lastResponse<ApiBody<PageOf<Category>>>().then((response) => {
    const names = response.body.data?.content.map((category) => category.name);
    assert.deepEqual(names, expectedNames, "category names in the order returned");
  });
});

Then("the total number of listed categories should be {int}", (expectedTotal: number) => {
  lastResponse<ApiBody<PageOf<Category>>>().then((response) => {
    assert.strictEqual(response.body.data?.totalElements, expectedTotal, "data.totalElements");
  });
});

Then("the main categories returned should be, in order:", (table: DataTable) => {
  const expectedNames = table.hashes().map((row) => row.name);
  lastResponse<ApiBody<Category[]>>().then((response) => {
    const names = response.body.data?.map((category) => category.name);
    assert.deepEqual(names, expectedNames, "main category names returned");
  });
});
