// Area: SHARED (all modules). Login preconditions, written once.
// Credentials come from cypress.config.ts (expose / env), never from a test or step definition.

import { adminAuthApi, LoginData } from "@api/admin/adminAuthApi";
import { clientAuthApi, RegisterRequest } from "@api/client-auth/clientAuthApi";
import { ApiResponse } from "@api/common/apiClient";

/** Alias names for the tokens of the current scenario (Cypress clears aliases between tests). */
export const ADMIN_TOKEN_ALIAS = "adminToken";
export const CLIENT_TOKEN_ALIAS = "clientToken";

/** localStorage key the Admin App reads its session from (see /ui/admin/js/admin-auth.js). */
const ADMIN_UI_SESSION_KEY = "qa.admin.session";
export const CLIENT_UI_SESSION_KEY = "qa.client.session";

function loginData(role: string, username: string, response: ApiResponse<LoginData>): LoginData {
  if (response.status !== 200 || !response.body.data) {
    throw new Error(`${role} login as "${username}" failed: HTTP ${response.status} – ${response.body.message}`);
  }
  return response.body.data;
}

export function loginAsAdmin(): Cypress.Chainable<LoginData> {
  const username: string = Cypress.expose("adminUser");
  return cy
    .env(["adminPass"])
    .then(({ adminPass }) => adminAuthApi.login(username, adminPass))
    .then((response) => loginData("Admin", username, response));
}

type ClientProfile = Omit<RegisterRequest, "password" | "confirmPassword">;

/** Named test Clients persist between runs. A conflict is safe only if the subsequent login succeeds. */
function registerTestClient(username: string, password: string) {
  return cy.fixture<ClientProfile>("payloads/client-auth/client-account.json").then((profile) => {
    const account = {
      ...profile,
      username,
      email: profile.email.replace("{username}", username),
      password,
      confirmPassword: password,
    };
    return clientAuthApi.register(account, true).then(({ status }) => {
      if (status !== 201 && status !== 409) {
        throw new Error(`Could not register Client "${username}": HTTP ${status}`);
      }
    });
  });
}

export function loginAsClient(username: string = Cypress.expose("clientUser")): Cypress.Chainable<LoginData> {
  const seeded = username === Cypress.expose("clientUser");
  const key = seeded ? "clientPass" : "testClientPass";
  return cy.env([key]).then((credentials) => {
    const password = credentials[key];
    if (!password) throw new Error(`Missing ${seeded ? "CLIENT_PASSWORD" : "TEST_CLIENT_PASSWORD"} for Client login.`);
    if (!seeded) registerTestClient(username, password);
    return clientAuthApi.login(username, password).then((response) => loginData("Client", username, response));
  });
}

export function clientTokenFor(username: string): Cypress.Chainable<string> {
  return loginAsClient(username).then(({ token }) => token);
}

export function adminToken(): Cypress.Chainable<string> {
  return cy.get<string>(`@${ADMIN_TOKEN_ALIAS}`, { log: false });
}

export function clientToken(): Cypress.Chainable<string> {
  return cy.get<string>(`@${CLIENT_TOKEN_ALIAS}`, { log: false });
}

/** Saves a login in the open page's localStorage, in the format both web apps read (SRS 3.4). */
function storeSession(key: string, login: LoginData): void {
  cy.window({ log: false }).then((win) => {
    win.localStorage.setItem(
      key,
      JSON.stringify({
        token: login.token,
        expiresAt: login.expiresAt,
        username: login.user.username,
        fullName: login.user.fullName,
      }),
    );
  });
}

/**
 * Puts an Admin login into the browser the way the Admin App stores it, so UI tests start
 * already logged in. Login itself is a precondition here, not the behaviour under test.
 */
export function startAdminUiSession(login: LoginData): void {
  cy.session("admin-ui", () => {
    cy.visit("/admin/login");
    storeSession(ADMIN_UI_SESSION_KEY, login);
  });
}

/** Puts a Client login into the browser in the format used by ClientAuth. */
export function startClientUiSession(login: LoginData): void {
  cy.session(`client-ui-${login.user.username}`, () => {
    cy.visit("/client/plants");
    storeSession(CLIENT_UI_SESSION_KEY, login);
  });
}

/** Adds a Client login to the page that is already open, keeping the Admin login of the same browser. */
export function addClientUiSession(login: LoginData): void {
  storeSession(CLIENT_UI_SESSION_KEY, login);
}
