// Area: REG – Client Registration & Login (owner: Dinusha, 225034T).
// Test data helpers for Client Registration API and UI tests (SRS 7.1, 7.2).
// Loads default payloads from resources/payloads/client-auth/registration.json and tracks
// created test accounts so hooks remove them after every scenario, even on failure.

import { adminUsersApi, UserStatus } from "@api/admin/adminUsersApi";
import { clientAuthApi, RegisteredUser, RegisterPayload, RegisterRequest } from "@api/client-auth/clientAuthApi";
import { loginAsAdmin } from "@support/common/auth";

export const REGISTRATION_PAYLOAD = "payloads/client-auth/registration.json";

/** Allows feature DataTables to preserve leading/trailing spaces by wrapping cells in double quotes. */
export function unquote(value: string | undefined): string {
  if (value === undefined) return "";
  return value.length >= 2 && value.startsWith('"') && value.endsWith('"') ? value.slice(1, -1) : value;
}

const trackedUsernames = new Set<string>();
const trackedEmails = new Set<string>();
const preconditionUsernames = new Set<string>();
const preconditionEmails = new Set<string>();

export function trackUserForCleanup(username?: string, email?: string): void {
  if (username?.trim()) trackedUsernames.add(username.trim().toLowerCase());
  if (email?.trim()) trackedEmails.add(email.trim().toLowerCase());
}

export function clearTrackedUsers(): Cypress.Chainable<unknown> | void {
  const usernames = [...trackedUsernames];
  const emails = [...trackedEmails];
  trackedUsernames.clear();
  trackedEmails.clear();
  preconditionUsernames.clear();
  preconditionEmails.clear();
  if (usernames.length === 0 && emails.length === 0) return;
  return cy.task("clientAuth:deleteUsers", { usernames, emails }, { log: false });
}

/**
 * Removes stale residue for the target username/email before a registration attempt,
 * while never deleting accounts created as preconditions earlier in the same scenario.
 */
export function ensureAbsent(username?: string, email?: string): Cypress.Chainable<unknown> {
  const u = username?.trim().toLowerCase();
  const e = email?.trim().toLowerCase();
  const usernames = u && !preconditionUsernames.has(u) ? [u] : [];
  const emails = e && !preconditionEmails.has(e) ? [e] : [];
  trackUserForCleanup(username, email);
  return cy.task("clientAuth:deleteUsers", { usernames, emails }, { log: false });
}

/** Builds a registration payload from resources/payloads/client-auth/registration.json with overrides. */
export function registrationPayload(
  overrides: RegisterPayload = {},
  omitFields: Array<keyof RegisterPayload> = [],
): Cypress.Chainable<RegisterPayload> {
  return cy.fixture<RegisterRequest>(REGISTRATION_PAYLOAD).then((base) => {
    const payload: RegisterPayload = { ...base, ...overrides };
    omitFields.forEach((field) => delete payload[field]);
    return payload;
  });
}

export interface PreconditionClient {
  fullName?: string;
  email: string;
  username: string;
  password?: string;
  status?: UserStatus;
}

/**
 * Creates a clean precondition Client account via the registration endpoint (with fromWebPage = true
 * so the precondition account can log in), optionally deactivating it, and tracks it for cleanup.
 */
export function createPreconditionClient(options: PreconditionClient): Cypress.Chainable<RegisteredUser> {
  const u = options.username.trim().toLowerCase();
  const e = options.email.trim().toLowerCase();
  trackUserForCleanup(options.username, options.email);

  return cy
    .task("clientAuth:deleteUsers", { usernames: [u], emails: [e] }, { log: false })
    .then(() =>
      registrationPayload({
        fullName: options.fullName ?? "Dinusha Precondition",
        email: options.email,
        username: options.username,
        ...(options.password ? { password: options.password, confirmPassword: options.password } : {}),
      }),
    )
    .then((body) => clientAuthApi.register(body, true))
    .then((res) => {
      if (res.status !== 201 || !res.body.data) {
        throw new Error(`Could not create precondition Client "${options.username}": HTTP ${res.status} – ${res.body.message}`);
      }
      preconditionUsernames.add(u);
      preconditionEmails.add(e);
      const user = res.body.data;
      if (options.status === "INACTIVE") {
        return loginAsAdmin()
          .then(({ token }) => adminUsersApi.deactivate(token, user.id))
          .then((deact) => {
            if (deact.status !== 200) {
              throw new Error(`Could not deactivate precondition Client "${options.username}": HTTP ${deact.status}`);
            }
            return { ...user, status: "INACTIVE" };
          });
      }
      return cy.wrap(user, { log: false });
    });
}
