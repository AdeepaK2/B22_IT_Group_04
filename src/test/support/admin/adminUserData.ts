// Area: ADM – Admin Access, Dashboard & Users (owner: Lasitha, 224129G).
// Test data helpers for Admin Dashboard & User Management.
// Client accounts persist in the database (users cannot be deleted), so dedicated test accounts
// are registered on first use and their ACTIVE/INACTIVE state is explicitly set and restored in hooks.

import { LoginData } from "@api/admin/adminAuthApi";
import { AdminUser, adminUsersApi, UserListQuery, UserStatus } from "@api/admin/adminUsersApi";
import { clientAuthApi, RegisterRequest } from "@api/client-auth/clientAuthApi";
import { MAX_PAGE_SIZE } from "@api/common/apiClient";

const CLIENT_ACCOUNT_PAYLOAD = "payloads/admin/client-account.json";
export const USER_UPDATE_PAYLOAD = "payloads/admin/user-update.json";
const CLIENT_UI_SESSION_KEY = "qa.client.session";

type ClientProfile = Omit<RegisterRequest, "password" | "confirmPassword">;

export interface EnsureClientOptions {
  username: string;
  email?: string;
  fullName?: string;
  status?: UserStatus;
}

/** Tracks user IDs whose status may be changed during a scenario so hooks restore them to ACTIVE. */
const usersToRestore = new Set<number>();

export function markUserForRestore(id: number): void {
  usersToRestore.add(id);
}

export function restoreTrackedUsers(adminToken: string): void {
  const ids = [...usersToRestore];
  usersToRestore.clear();
  ids.forEach((id) => {
    adminUsersApi.activate(adminToken, id).then(({ status }) => {
      // 200 = re-activated; 409 = already active.
      if (status !== 200 && status !== 409) {
        throw new Error(`Could not restore user ID ${id} to ACTIVE: HTTP ${status}`);
      }
    });
  });
}

function testClientPassword(): Cypress.Chainable<string> {
  return cy.env(["testClientPass"]).then(({ testClientPass }) => {
    if (!testClientPass) {
      throw new Error("Missing TEST_CLIENT_PASSWORD in .env for registering dedicated test Clients.");
    }
    return testClientPass as string;
  });
}

/** Registers a Client account on first use (201 = created, 409 = already exists). */
export function registerClientIfNeeded(options: Omit<EnsureClientOptions, "status">) {
  return testClientPassword().then((password) =>
    cy.fixture<ClientProfile>(CLIENT_ACCOUNT_PAYLOAD).then((template) => {
      const username = options.username;
      const body: RegisterRequest = {
        fullName: options.fullName ?? template.fullName,
        email: options.email ?? template.email.replace("{username}", username.toLowerCase()),
        username,
        password,
        confirmPassword: password,
      };
      return clientAuthApi.register(body, true).then(({ status, body: resBody }) => {
        if (status !== 201 && status !== 409) {
          throw new Error(`Could not register Client "${username}": HTTP ${status} – ${resBody.message}`);
        }
      });
    }),
  );
}

/** Fetches all pages of /api/admin/users matching the query. */
export function listAllClientUsers(
  adminToken: string,
  query: Omit<UserListQuery, "page" | "size"> = {},
): Cypress.Chainable<AdminUser[]> {
  const collected: AdminUser[] = [];

  const fetchPage = (page: number): Cypress.Chainable<AdminUser[]> =>
    adminUsersApi.list(adminToken, { ...query, page, size: MAX_PAGE_SIZE }).then((res) => {
      if (res.status !== 200 || !res.body.data) {
        throw new Error(`Could not list users (page ${page}): HTTP ${res.status} – ${res.body.message}`);
      }
      collected.push(...res.body.data.content);
      return res.body.data.last ? cy.wrap(collected, { log: false }) : fetchPage(page + 1);
    });

  return fetchPage(1);
}

/** Finds an existing Client user by exact username (case-insensitive). */
export function findUserByUsername(adminToken: string, username: string): Cypress.Chainable<AdminUser> {
  return listAllClientUsers(adminToken, { search: username }).then((users) => {
    const match = users.find((u) => u.username.toLowerCase() === username.toLowerCase());
    if (!match) {
      throw new Error(`Client user "${username}" was not found via GET /api/admin/users.`);
    }
    return match;
  });
}

/** Sets a Client user's status to ACTIVE or INACTIVE if it differs from the desired state. */
export function setUserStatus(adminToken: string, user: AdminUser, desired: UserStatus): Cypress.Chainable<AdminUser> {
  markUserForRestore(user.id);
  if (user.status === desired) {
    return cy.wrap(user, { log: false });
  }
  const action = desired === "INACTIVE"
    ? adminUsersApi.deactivate(adminToken, user.id)
    : adminUsersApi.activate(adminToken, user.id);

  return action.then((res) => {
    if (res.status !== 200 || !res.body.data) {
      throw new Error(`Could not set user "${user.username}" to ${desired}: HTTP ${res.status} – ${res.body.message}`);
    }
    return res.body.data;
  });
}

/** Ensures a dedicated Client account exists and is in the requested status (default ACTIVE). */
export function ensureClientUser(adminToken: string, options: EnsureClientOptions): Cypress.Chainable<AdminUser> {
  const desired = options.status ?? "ACTIVE";
  return registerClientIfNeeded(options)
    .then(() => findUserByUsername(adminToken, options.username))
    .then((user) => setUserStatus(adminToken, user, desired));
}

/** Logs in as a dedicated test Client (using TEST_CLIENT_PASSWORD) and returns LoginData. */
export function loginAsTestClient(username: string): Cypress.Chainable<LoginData> {
  return testClientPassword().then((password) =>
    clientAuthApi.login(username, password).then((res) => {
      if (res.status !== 200 || !res.body.data) {
        throw new Error(`Client login as "${username}" failed: HTTP ${res.status} – ${res.body.message}`);
      }
      return res.body.data;
    }),
  );
}

/** Stores a Client session in browser localStorage the way ClientAuth.save() does (SRS 3.4). */
export function setClientUiSession(login: LoginData): void {
  cy.window({ log: false }).then((win) => {
    win.localStorage.setItem(
      CLIENT_UI_SESSION_KEY,
      JSON.stringify({
        token: login.token,
        expiresAt: login.expiresAt,
        username: login.user.username,
        fullName: login.user.fullName,
      }),
    );
  });
}
