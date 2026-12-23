// Area: SHARED (all modules). Login preconditions, written once.
// Credentials come from cypress.config.ts (expose / env), never from a test or step definition.

import { adminAuthApi, LoginData } from "../../api/admin/adminAuthApi";
import { clientAuthApi } from "../../api/client-auth/clientAuthApi";
import { ApiResponse } from "../../api/common/apiClient";

/** Alias names for the tokens of the current scenario (Cypress clears aliases between tests). */
export const ADMIN_TOKEN_ALIAS = "adminToken";
export const CLIENT_TOKEN_ALIAS = "clientToken";

/** localStorage key the Admin App reads its session from (see /ui/admin/js/admin-auth.js). */
const ADMIN_UI_SESSION_KEY = "qa.admin.session";
const CLIENT_UI_SESSION_KEY = "qa.client.session";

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

export function loginAsClient(): Cypress.Chainable<LoginData> {
  const username: string = Cypress.expose("clientUser");
  return cy
    .env(["clientPass"])
    .then(({ clientPass }) => clientAuthApi.login(username, clientPass))
    .then((response) => loginData("Client", username, response));
}

export function adminToken(): Cypress.Chainable<string> {
  return cy.get<string>(`@${ADMIN_TOKEN_ALIAS}`);
}

export function clientToken(): Cypress.Chainable<string> {
  return cy.get<string>(`@${CLIENT_TOKEN_ALIAS}`);
}

/**
 * Puts an Admin login into the browser the way the Admin App stores it, so UI tests start
 * already logged in. Login itself is a precondition here, not the behaviour under test.
 */
export function startAdminUiSession(login: LoginData): void {
  cy.session("admin-ui", () => {
    cy.visit("/admin/login");
    cy.window().then((win) => {
      win.localStorage.setItem(
        ADMIN_UI_SESSION_KEY,
        JSON.stringify({
          token: login.token,
          expiresAt: login.expiresAt,
          username: login.user.username,
          fullName: login.user.fullName,
        }),
      );
    });
  });
}

/** Puts a Client login into the browser in the format used by ClientAuth. */
export function startClientUiSession(login: LoginData): void {
  cy.session(`client-ui-${login.user.username}`, () => {
    cy.visit("/client/plants");
    cy.window().then((win) => {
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
  });
}
