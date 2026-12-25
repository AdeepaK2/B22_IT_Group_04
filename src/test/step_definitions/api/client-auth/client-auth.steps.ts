// Area: REG – Client Registration & Login (owner: Dinusha, 225034T).
// Step definitions for features/api/client-auth/client-auth.feature (TC_API_REG_001 – 015)
// and features/api/client-auth/security.feature (BUG_REG_002).
// Assertions live here; API clients only send requests.

import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { LoginData } from "@api/admin/adminAuthApi";
import { AdminUser, adminUsersApi, UserStatus } from "@api/admin/adminUsersApi";
import { clientAuthApi, RegisteredUser, RegisterPayload } from "@api/client-auth/clientAuthApi";
import { ApiBody, ApiResponse, MAX_PAGE_SIZE, mediaType, PageOf } from "@api/common/apiClient";
import { lastResponse, RESPONSE_ALIAS } from "@support/common/aliases";
import { loginAsAdmin } from "@support/common/auth";
import {
  createPreconditionClient,
  ensureAbsent,
  registrationPayload,
} from "@support/client-auth/clientAuthData";

const BATCH_RESULTS_ALIAS = "regBatchResults";
const SAVED_REG_TOKEN_ALIAS = "regSavedClientToken";
const SAVED_REG_USER_ID_ALIAS = "regSavedClientId";
const BUG_REG_002_RESULTS_ALIAS = "bugReg002Results";

interface BatchResult {
  row: Record<string, string>;
  response: ApiResponse<RegisteredUser>;
  expectedField: string;
  expectedError: string;
}

interface BugReg002Results {
  listResponse: ApiResponse<PageOf<AdminUser>>;
  activateResponse: ApiResponse<AdminUser>;
}

/** Allows feature DataTables to preserve leading/trailing spaces by wrapping cells in double quotes. */
function unquote(value: string | undefined): string {
  if (value === undefined) return "";
  return value.length >= 2 && value.startsWith('"') && value.endsWith('"') ? value.slice(1, -1) : value;
}

function rowToOverrides(row: Record<string, string>): RegisterPayload {
  const overrides: RegisterPayload = {};
  if ("fullName" in row) overrides.fullName = unquote(row.fullName);
  if ("email" in row) overrides.email = unquote(row.email);
  if ("username" in row) overrides.username = unquote(row.username);
  if ("password" in row) overrides.password = unquote(row.password);
  if ("confirmPassword" in row) overrides.confirmPassword = unquote(row.confirmPassword);
  return overrides;
}

function assertJsonContentType(response: ApiResponse<unknown>, label: string): void {
  assert.strictEqual(mediaType(response.headers["content-type"]), "application/json", `${label} Content-Type`);
}

function searchClientUsersAsAdmin(search: string): Cypress.Chainable<PageOf<AdminUser>> {
  return loginAsAdmin()
    .then(({ token }) => adminUsersApi.list(token, { search, size: MAX_PAGE_SIZE }))
    .then((res) => {
      assert.strictEqual(res.status, 200, `GET /api/admin/users?search=${search} HTTP status`);
      assertJsonContentType(res, "admin user search");
      assert.strictEqual(res.body.success, true, "admin user search success flag");
      return res.body.data as PageOf<AdminUser>;
    });
}

// ── Preconditions ────────────────────────────────────────────────────────────

Given(
  "a registered client account {string} exists with email {string} and status {string}",
  (username: string, email: string, status: string) => {
    createPreconditionClient({ username, email, status: status as UserStatus }).then((user) => {
      cy.wrap(user.id, { log: false }).as(SAVED_REG_USER_ID_ALIAS);
    });
  },
);

Given(
  "a registered client account {string} exists with email {string} and password {string} and status {string}",
  (username: string, email: string, password: string, status: string) => {
    createPreconditionClient({ username, email, password, status: status as UserStatus }).then((user) => {
      cy.wrap(user.id, { log: false }).as(SAVED_REG_USER_ID_ALIAS);
    });
  },
);

Given(
  "the registered client {string} has obtained an API token using password {string}",
  (username: string, password: string) => {
    clientAuthApi.login(username, password).then((res) => {
      assert.strictEqual(res.status, 200, `precondition login for "${username}"`);
      assert.isString(res.body.data?.token, `precondition token for "${username}"`);
      cy.wrap(res.body.data!.token, { log: false }).as(SAVED_REG_TOKEN_ALIAS);
    });
  },
);

Given("the admin has deactivated the registered client {string}", (username: string) => {
  cy.get<number>(`@${SAVED_REG_USER_ID_ALIAS}`, { log: false }).then((userId) =>
    loginAsAdmin()
      .then(({ token }) => adminUsersApi.deactivate(token, userId))
      .then((res) => {
        assert.strictEqual(res.status, 200, `precondition deactivate for "${username}"`);
        assert.strictEqual(res.body.data?.status, "INACTIVE", `precondition status for "${username}"`);
      }),
  );
});

// ── Actions ──────────────────────────────────────────────────────────────────

When("a guest registers via API with:", (table: DataTable) => {
  const overrides = rowToOverrides(table.hashes()[0]);
  ensureAbsent(overrides.username, overrides.email)
    .then(() => registrationPayload(overrides))
    .then((body) => clientAuthApi.register(body).as(RESPONSE_ALIAS));
});

When("a guest registers via API with injected role {string} and:", (role: string, table: DataTable) => {
  const overrides = { ...rowToOverrides(table.hashes()[0]), role };
  ensureAbsent(overrides.username, overrides.email)
    .then(() => registrationPayload(overrides))
    .then((body) => clientAuthApi.register(body).as(RESPONSE_ALIAS));
});

When("a guest registers via API with Bearer token {string} and:", (token: string, table: DataTable) => {
  const overrides = rowToOverrides(table.hashes()[0]);
  ensureAbsent(overrides.username, overrides.email)
    .then(() => registrationPayload(overrides))
    .then((body) => clientAuthApi.register(body, false, token).as(RESPONSE_ALIAS));
});

When(
  "a guest submits invalid registration payloads expecting error on {string} with message {string}:",
  (expectedField: string, expectedError: string, table: DataTable) => {
    const results: BatchResult[] = [];
    const rows = table.hashes();
    rows.forEach((row) => {
      const overrides = rowToOverrides(row);
      ensureAbsent(overrides.username, overrides.email)
        .then(() => registrationPayload(overrides))
        .then((body) => clientAuthApi.register(body))
        .then((response) => {
          results.push({ row, response, expectedField, expectedError });
        });
    });
    cy.wrap(results, { log: false }).as(BATCH_RESULTS_ALIAS);
  },
);

When("the client logs in via API with username {string} and password {string}", (username: string, password: string) => {
  clientAuthApi.login(username, password).as(RESPONSE_ALIAS);
});

When("the deactivated client sends Admin API requests to list users and reactivate {string}", (_username: string) => {
  cy.get<string>(`@${SAVED_REG_TOKEN_ALIAS}`, { log: false }).then((deactivatedToken) =>
    cy.get<number>(`@${SAVED_REG_USER_ID_ALIAS}`, { log: false }).then((userId) =>
      adminUsersApi.list(deactivatedToken, { size: MAX_PAGE_SIZE }).then((listResponse) =>
        adminUsersApi.activate(deactivatedToken, userId).then((activateResponse) => {
          const results: BugReg002Results = { listResponse, activateResponse };
          cy.wrap(results, { log: false }).as(BUG_REG_002_RESULTS_ALIAS);
        }),
      ),
    ),
  );
});

// ── Assertions ───────────────────────────────────────────────────────────────

Then(
  "the registered client response should have username {string}, email {string}, role {string}, and status {string}",
  (username: string, email: string, role: string, status: string) => {
    lastResponse<ApiBody<RegisteredUser>>().then((res) => {
      const data = res.body.data;
      assert.isObject(data, "registered client data");
      assert.isNumber(data?.id, "registered client id");
      assert.strictEqual(data?.username, username, "registered client username");
      assert.strictEqual(data?.email, email, "registered client email");
      assert.strictEqual(data?.role, role, "registered client role");
      assert.strictEqual(data?.status, status, "registered client status");
    });
  },
);

Then(
  "the registered client response should have full name {string}, email {string}, and username {string}",
  (fullName: string, email: string, username: string) => {
    lastResponse<ApiBody<RegisteredUser>>().then((res) => {
      const data = res.body.data;
      assert.isObject(data, "registered client data");
      assert.strictEqual(data?.fullName, fullName, "fullName");
      assert.strictEqual(data?.email, email, "email");
      assert.strictEqual(data?.username, username, "username");
    });
  },
);

Then("the registered client response should have role {string}", (role: string) => {
  lastResponse<ApiBody<RegisteredUser>>().then((res) => {
    assert.strictEqual(res.body.data?.role, role, "registered client role");
  });
});

Then(
  "the registered client response should have username {string} and role {string}",
  (username: string, role: string) => {
    lastResponse<ApiBody<RegisteredUser>>().then((res) => {
      assert.strictEqual(res.body.data?.username, username, "registered client username");
      assert.strictEqual(res.body.data?.role, role, "registered client role");
    });
  },
);

Then("the client login response should contain a valid token", () => {
  lastResponse<ApiBody<LoginData>>().then((res) => {
    assert.strictEqual(res.body.success, true, "login response success flag");
    assert.isString(res.body.data?.token, "client JWT token");
    assert.isNotEmpty(res.body.data?.token, "client JWT token should not be empty");
  });
});

Then("no client account matching {string} should exist", (search: string) => {
  searchClientUsersAsAdmin(search).then((page) => {
    assert.strictEqual(page.totalElements, 0, `expected no client accounts matching "${search}"`);
  });
});

Then(
  "exactly {int} client account matching {string} should exist with username {string}",
  (expectedCount: number, search: string, expectedUsername: string) => {
    searchClientUsersAsAdmin(search).then((page) => {
      assert.strictEqual(page.totalElements, expectedCount, `client accounts matching "${search}"`);
      assert.strictEqual(page.content[0]?.username, expectedUsername, "retained existing username");
    });
  },
);

Then("all submitted invalid registrations should have been rejected with status {int}", (expectedStatus: number) => {
  cy.get<BatchResult[]>(`@${BATCH_RESULTS_ALIAS}`, { log: false }).then((results) => {
    assert.isNotEmpty(results, "submitted registration requests");
    results.forEach(({ row, response, expectedField, expectedError }) => {
      const label = `registration for "${row.username || row.email}"`;
      assert.strictEqual(response.status, expectedStatus, `${label} HTTP status (body: ${JSON.stringify(response.body)})`);
      assertJsonContentType(response, label);
      assert.strictEqual(response.body.success, false, `${label} success flag`);
      assert.strictEqual(response.body.message, "Validation failed", `${label} message`);
      assert.strictEqual(
        response.body.errors?.[expectedField],
        expectedError,
        `${label} errors.${expectedField}`,
      );
    });
  });
});

Then(
  "both Admin API requests should be rejected with 401, Client account data should be withheld, and {string} should remain {string}",
  (username: string, expectedStatus: string) => {
    cy.get<BugReg002Results>(`@${BUG_REG_002_RESULTS_ALIAS}`, { log: false }).then(({ listResponse, activateResponse }) =>
      searchClientUsersAsAdmin(username).then((page) => {
        const account = page.content.find((u) => u.username.toLowerCase() === username.toLowerCase());
        const violations: string[] = [];

        if (listResponse.status !== 401) {
          const exposedCount = listResponse.body.data?.content?.length ?? 0;
          violations.push(
            `GET /api/admin/users returned HTTP ${listResponse.status} instead of 401 (exposed ${exposedCount} client accounts)`,
          );
        }
        if (listResponse.body.data !== undefined) {
          violations.push("GET /api/admin/users returned client account data instead of withholding it");
        }
        if (activateResponse.status !== 401) {
          violations.push(
            `PATCH /api/admin/users/{id}/activate returned HTTP ${activateResponse.status} instead of 401 (${activateResponse.body.message})`,
          );
        }
        if (account?.status !== expectedStatus) {
          violations.push(`account "${username}" status became "${account?.status}" instead of remaining "${expectedStatus}"`);
        }

        assert.isEmpty(violations, `BUG_REG_002 reproduced: ${violations.join("; ")}`);
      }),
    );
  },
);
