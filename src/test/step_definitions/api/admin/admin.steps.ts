// Area: ADM – Admin Access, Dashboard & Users (owner: Lasitha, 224129G).
// Step definitions for Admin Dashboard & User Management API tests (SRS 6.2, 6.6).
// Assertions live here; API clients only send requests.

import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { adminDashboardApi, DashboardSummary } from "@api/admin/adminDashboardApi";
import { AdminUser, adminUsersApi, UserListQuery, UserStatus } from "@api/admin/adminUsersApi";
import { purchaseApi } from "@api/catalog/purchaseApi";
import { categoryApi } from "@api/category/categoryApi";
import { ApiBody, MAX_PAGE_SIZE, PageOf } from "@api/common/apiClient";
import { plantApi } from "@api/plant/plantApi";
import { salesApi } from "@api/sales/salesApi";
import {
  ensureClientUser,
  findUserByUsername,
  listAllClientUsers,
  markUserForRestore,
  setUserStatus,
  USER_UPDATE_PAYLOAD,
} from "@support/admin/adminUserData";
import { lastResponse, RESPONSE_ALIAS } from "@support/common/aliases";
import { adminToken, clientToken, clientTokenFor } from "@support/common/auth";

const SAVED_CLIENT_TOKEN_ALIAS = "admSavedClientToken";
const RECORDED_USER_ALIAS = "admRecordedUser";
const ISO_UTC_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

// ── Preconditions ────────────────────────────────────────────────────────────

Given("the following dedicated client users exist:", (table: DataTable) => {
  adminToken().then((token) => {
    table.hashes().forEach((row) => {
      ensureClientUser(token, {
        username: row.username,
        email: row.email || undefined,
        fullName: row.fullName || undefined,
        status: (row.status as UserStatus) || "ACTIVE",
      });
    });
  });
});

Given("dedicated client user {string} exists with status {string}", (username: string, status: string) => {
  adminToken().then((token) => {
    ensureClientUser(token, { username, status: status as UserStatus });
  });
});

Given("dedicated client {string} has obtained a valid API token", (username: string) => {
  clientTokenFor(username).then((token) => {
    cy.wrap(token, { log: false }).as(SAVED_CLIENT_TOKEN_ALIAS);
  });
});

Given("the admin has deactivated client user {string} via API", (username: string) => {
  adminToken().then((token) =>
    findUserByUsername(token, username).then((user) => setUserStatus(token, user, "INACTIVE")),
  );
});

Given("the current details of client user {string} are recorded", (username: string) => {
  adminToken().then((token) =>
    findUserByUsername(token, username).then((user) => {
      cy.wrap(user, { log: false }).as(RECORDED_USER_ALIAS);
    }),
  );
});

// ── Actions ──────────────────────────────────────────────────────────────────

When("an unauthenticated request is sent to the Admin Dashboard API", () => {
  adminDashboardApi.summary().as(RESPONSE_ALIAS);
});

When("a request is sent to the Admin Users API with Bearer token {string}", (badToken: string) => {
  adminUsersApi.list(badToken).as(RESPONSE_ALIAS);
});

When("the client requests the Admin Dashboard API", () => {
  clientToken().then((token) => adminDashboardApi.summary(token).as(RESPONSE_ALIAS));
});

When("the client requests the Admin Users API", () => {
  clientToken().then((token) => adminUsersApi.list(token).as(RESPONSE_ALIAS));
});

When("the admin requests the Admin Dashboard API", () => {
  adminToken().then((token) => adminDashboardApi.summary(token).as(RESPONSE_ALIAS));
});

When("the admin requests the Admin Users API with default parameters", () => {
  adminToken().then((token) => adminUsersApi.list(token).as(RESPONSE_ALIAS));
});

When("the admin searches the Admin Users API for {string}", (search: string) => {
  adminToken().then((token) => adminUsersApi.list(token, { search, size: MAX_PAGE_SIZE }).as(RESPONSE_ALIAS));
});

When(
  "the admin lists users via API with status {string} sorted by {string} {string}",
  (status: string, sortBy: string, sortDir: string) => {
    adminToken().then((token) =>
      adminUsersApi.list(token, { status: status as UserListQuery["status"], sortBy, sortDir, size: MAX_PAGE_SIZE }).as(RESPONSE_ALIAS),
    );
  },
);

When("the admin deactivates client user {string} via API", (username: string) => {
  adminToken().then((token) =>
    findUserByUsername(token, username).then((user) => {
      markUserForRestore(user.id);
      return adminUsersApi.deactivate(token, user.id).as(RESPONSE_ALIAS);
    }),
  );
});

When("the admin activates client user {string} via API", (username: string) => {
  adminToken().then((token) =>
    findUserByUsername(token, username).then((user) => adminUsersApi.activate(token, user.id).as(RESPONSE_ALIAS)),
  );
});

When("the admin sends a deactivate request for user ID {int}", (id: number) => {
  adminToken().then((token) => adminUsersApi.deactivate(token, id).as(RESPONSE_ALIAS));
});

When("the admin sends an activate request for user ID {int}", (id: number) => {
  adminToken().then((token) => adminUsersApi.activate(token, id).as(RESPONSE_ALIAS));
});

When("the saved client token calls the Client Purchases API", () => {
  cy.get<string>(`@${SAVED_CLIENT_TOKEN_ALIAS}`, { log: false }).then((token) =>
    purchaseApi.list(token).as(RESPONSE_ALIAS),
  );
});

When("the admin sends a DELETE request for client user {string}", (username: string) => {
  adminToken().then((token) =>
    findUserByUsername(token, username).then((user) => adminUsersApi.remove(token, user.id).as(RESPONSE_ALIAS)),
  );
});

When("the admin sends a PUT update request for client user {string}", (username: string) => {
  adminToken().then((token) =>
    cy.fixture<Record<string, unknown>>(USER_UPDATE_PAYLOAD).then((body) =>
      findUserByUsername(token, username).then((user) => adminUsersApi.update(token, user.id, body).as(RESPONSE_ALIAS)),
    ),
  );
});

// ── Assertions ───────────────────────────────────────────────────────────────

Then(
  "the dashboard summary should show {int} main categories and {int} sub-categories",
  (mainCount: number, subCount: number) => {
    lastResponse<ApiBody<DashboardSummary>>().then(({ body }) => {
      assert.strictEqual(body.success, true, "response 'success' flag");
      assert.strictEqual(body.data?.categories.mainCategories, mainCount, "dashboard mainCategories");
      assert.strictEqual(body.data?.categories.subCategories, subCount, "dashboard subCategories");
    });
  },
);

Then(
  "the dashboard summary should show {int} total plants and {int} low-stock plants",
  (totalPlants: number, lowStock: number) => {
    lastResponse<ApiBody<DashboardSummary>>().then(({ body }) => {
      assert.strictEqual(body.data?.plants.total, totalPlants, "dashboard plants.total");
      assert.strictEqual(body.data?.plants.lowStock, lowStock, "dashboard plants.lowStock");
    });
  },
);

Then("the dashboard summary should show {int} total sales and revenue {float}", (totalSales: number, revenue: number) => {
  lastResponse<ApiBody<DashboardSummary>>().then(({ body }) => {
    assert.strictEqual(body.data?.sales.total, totalSales, "dashboard sales.total");
    assert.strictEqual(Number(body.data?.sales.revenue), revenue, "dashboard sales.revenue");
  });
});

Then("the dashboard summary counts should match the underlying Admin list APIs and exclude admin accounts", () => {
  lastResponse<ApiBody<DashboardSummary>>().then(({ body }) => {
    const summary = body.data!;
    adminToken().then((token) => {
      categoryApi.list(token, { size: MAX_PAGE_SIZE }).then((catRes) => {
        const cats = catRes.body.data!.content;
        const mainCount = cats.filter((c) => c.parentId === null).length;
        const subCount = cats.filter((c) => c.parentId !== null).length;
        assert.strictEqual(summary.categories.mainCategories, mainCount, "main categories vs list API");
        assert.strictEqual(summary.categories.subCategories, subCount, "sub categories vs list API");
      });

      plantApi.list(token, { size: MAX_PAGE_SIZE }).then((plantRes) => {
        const plants = plantRes.body.data!.content;
        const lowStockCount = plants.filter((p) => p.quantity < 5).length;
        assert.strictEqual(summary.plants.total, plantRes.body.data!.totalElements, "plants total vs list API");
        assert.strictEqual(summary.plants.lowStock, lowStockCount, "plants lowStock (< 5) vs list API");
      });

      salesApi.list(token, { size: MAX_PAGE_SIZE }).then((saleRes) => {
        const sales = saleRes.body.data!.content;
        const totalRevenue = sales.reduce((acc, s) => acc + Number(s.totalPrice), 0);
        assert.strictEqual(summary.sales.total, saleRes.body.data!.totalElements, "sales total vs list API");
        assert.closeTo(Number(summary.sales.revenue), totalRevenue, 0.001, "sales revenue vs list API");
      });

      listAllClientUsers(token).then((users) => {
        const adminUsername: string = Cypress.expose("adminUser");
        assert.isFalse(
          users.some((u) => u.username.toLowerCase() === adminUsername.toLowerCase() || u.role === "ADMIN"),
          "Client user list must exclude Admin accounts",
        );
        const activeCount = users.filter((u) => u.status === "ACTIVE").length;
        const inactiveCount = users.filter((u) => u.status === "INACTIVE").length;
        assert.strictEqual(summary.users.total, users.length, "users.total vs /api/admin/users");
        assert.strictEqual(summary.users.active, activeCount, "users.active vs /api/admin/users");
        assert.strictEqual(summary.users.inactive, inactiveCount, "users.inactive vs /api/admin/users");
        assert.isAtLeast(summary.users.active, 2, "at least 2 active clients present");
        assert.isAtLeast(summary.users.inactive, 1, "at least 1 inactive client present");
      });
    });
  });
});

Then("the user list response should use default page {int} and size {int}", (page: number, size: number) => {
  lastResponse<ApiBody<PageOf<AdminUser>>>().then(({ body }) => {
    assert.strictEqual(body.success, true, "response 'success' flag");
    assert.strictEqual(body.data?.page, page, "default page");
    assert.strictEqual(body.data?.size, size, "default size");
  });
});

Then("the admin account {string} should not appear in the user list", (adminUsername: string) => {
  lastResponse<ApiBody<PageOf<AdminUser>>>().then(({ body }) => {
    const usernames = body.data!.content.map((u) => u.username.toLowerCase());
    assert.notInclude(usernames, adminUsername.toLowerCase(), "Admin account must be excluded");
  });
});

Then("every user in the list should have valid Client fields and a UTC registeredAt timestamp", () => {
  lastResponse<ApiBody<PageOf<AdminUser>>>().then(({ body }) => {
    const users = body.data!.content;
    assert.isAbove(users.length, 0, "expected at least one Client user");
    users.forEach((user) => {
      assert.isNumber(user.id, "user.id");
      assert.isString(user.username, "user.username");
      assert.isString(user.fullName, "user.fullName");
      assert.isString(user.email, "user.email");
      assert.include(["ACTIVE", "INACTIVE"], user.status, `status for ${user.username}`);
      assert.match(user.registeredAt, ISO_UTC_REGEX, `registeredAt UTC ISO 8601 for ${user.username}`);
    });
  });
});

Then("the user list should be sorted by registeredAt descending", () => {
  lastResponse<ApiBody<PageOf<AdminUser>>>().then(({ body }) => {
    const timestamps = body.data!.content.map((u) => Date.parse(u.registeredAt));
    for (let i = 1; i < timestamps.length; i++) {
      assert.isAtLeast(timestamps[i - 1], timestamps[i], `registeredAt descending at index ${i}`);
    }
  });
});

Then(
  "the full Admin Users list should order {string}, {string}, {string} in that relative order",
  (first: string, second: string, third: string) => {
    adminToken().then((token) =>
      listAllClientUsers(token).then((users) => {
        const names = users.map((u) => u.username);
        const i1 = names.indexOf(first);
        const i2 = names.indexOf(second);
        const i3 = names.indexOf(third);
        assert.isAtLeast(i1, 0, `expected "${first}" in user list`);
        assert.isAtLeast(i2, 0, `expected "${second}" in user list`);
        assert.isAtLeast(i3, 0, `expected "${third}" in user list`);
        assert.isBelow(i1, i2, `"${first}" should appear before "${second}"`);
        assert.isBelow(i2, i3, `"${second}" should appear before "${third}"`);
      }),
    );
  },
);

Then("the user list response should include usernames {string} and {string}", (u1: string, u2: string) => {
  lastResponse<ApiBody<PageOf<AdminUser>>>().then(({ body }) => {
    assert.strictEqual(body.success, true, "response 'success' flag");
    const usernames = body.data!.content.map((u) => u.username);
    assert.include(usernames, u1, `expected "${u1}" in search results`);
    assert.include(usernames, u2, `expected "${u2}" in search results`);
  });
});

Then("the user list response should be empty with {int} total elements", (expectedTotal: number) => {
  lastResponse<ApiBody<PageOf<AdminUser>>>().then(({ body }) => {
    assert.strictEqual(body.success, true, "response 'success' flag");
    assert.deepEqual(body.data?.content, [], "expected empty data.content");
    assert.strictEqual(body.data?.totalElements, expectedTotal, "data.totalElements");
  });
});

Then("every returned user should have status {string}", (expectedStatus: string) => {
  lastResponse<ApiBody<PageOf<AdminUser>>>().then(({ body }) => {
    assert.strictEqual(body.success, true, "response 'success' flag");
    const users = body.data!.content;
    assert.isAbove(users.length, 0, `expected at least one ${expectedStatus} user`);
    users.forEach((user) => {
      assert.strictEqual(user.status, expectedStatus, `status for "${user.username}"`);
    });
  });
});

Then("the returned users should be sorted by username ascending", () => {
  lastResponse<ApiBody<PageOf<AdminUser>>>().then(({ body }) => {
    const names = body.data!.content.map((u) => u.username.toLowerCase());
    for (let i = 1; i < names.length; i++) {
      assert.isAtMost(
        names[i - 1].localeCompare(names[i]),
        0,
        `username ascending order at index ${i}: "${names[i - 1]}" vs "${names[i]}"`,
      );
    }
  });
});

Then(
  "the returned users should include {string} before {string} and exclude {string} and {string}",
  (first: string, second: string, excluded1: string, excluded2: string) => {
    lastResponse<ApiBody<PageOf<AdminUser>>>().then(({ body }) => {
      const names = body.data!.content.map((u) => u.username);
      const i1 = names.indexOf(first);
      const i2 = names.indexOf(second);
      assert.isAtLeast(i1, 0, `expected "${first}" in filtered users`);
      assert.isAtLeast(i2, 0, `expected "${second}" in filtered users`);
      assert.isBelow(i1, i2, `"${first}" should appear before "${second}"`);
      assert.notInclude(names, excluded1, `"${excluded1}" should be excluded`);
      assert.notInclude(names, excluded2, `"${excluded2}" should be excluded`);
    });
  },
);

Then("querying the Admin Users API with invalid parameters should return {int} with exact errors:", (status: number, table: DataTable) => {
  adminToken().then((token) => {
    table.hashes().forEach((row) => {
      const query: UserListQuery = { [row.param]: row.value };
      adminUsersApi.list(token, query).then((res) => {
        assert.strictEqual(res.status, status, `status for ${row.param}=${row.value}`);
        assert.strictEqual(res.body.success, false, `success flag for ${row.param}=${row.value}`);
        if (row.match === "contains") {
          assert.include(res.body.message, row.expectedMessage, `message for ${row.param}=${row.value}`);
        } else {
          assert.strictEqual(res.body.message, row.expectedMessage, `message for ${row.param}=${row.value}`);
        }
      });
    });
  });
});

Then("client user {string} should have status {string} via API", (username: string, expectedStatus: string) => {
  adminToken().then((token) =>
    findUserByUsername(token, username).then((user) => {
      assert.strictEqual(user.status, expectedStatus, `status of "${username}"`);
    }),
  );
});

Then("the response status code should be 404 or 405 and fail", () => {
  lastResponse<ApiBody>().then((response) => {
    assert.include([404, 405], response.status, `HTTP status code (body: ${JSON.stringify(response.body)})`);
    assert.strictEqual(response.body.success, false, "response 'success' flag");
  });
});

Then("client user {string} should retain the recorded details via API", (username: string) => {
  cy.get<AdminUser>(`@${RECORDED_USER_ALIAS}`, { log: false }).then((before) => {
    adminToken().then((token) =>
      findUserByUsername(token, username).then((after) => {
        assert.strictEqual(after.id, before.id, "user ID unchanged");
        assert.strictEqual(after.fullName, before.fullName, "fullName unchanged");
        assert.strictEqual(after.email, before.email, "email unchanged");
      }),
    );
  });
});
