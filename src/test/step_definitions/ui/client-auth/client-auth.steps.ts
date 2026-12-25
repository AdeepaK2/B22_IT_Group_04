// Area: REG – Client Registration & Login (owner: Dinusha, 225034T).
// Step definitions for features/ui/client-auth/client-auth.feature (TC_UI_REG_01 – 15).
// Assertions live here; Page Objects only provide locators and actions.

import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { adminUsersApi } from "@api/admin/adminUsersApi";
import { MAX_PAGE_SIZE } from "@api/common/apiClient";
import { ensureAbsent } from "@support/client-auth/clientAuthData";
import { loginAsAdmin } from "@support/common/auth";
import { clientHeader } from "@ui/client-auth/ClientHeader";
import { clientLoginPage } from "@ui/client-auth/ClientLoginPage";
import {
  clientRegisterPage,
  RegistrationField,
  RegistrationFormValues,
} from "@ui/client-auth/ClientRegisterPage";

const CLIENT_UI_SESSION_KEY = "qa.client.session";

/** Allows feature DataTables to preserve leading/trailing spaces by wrapping cells in double quotes. */
function unquote(value: string | undefined): string {
  if (value === undefined) return "";
  return value.length >= 2 && value.startsWith('"') && value.endsWith('"') ? value.slice(1, -1) : value;
}

function rowToFormValues(row: Record<string, string>): RegistrationFormValues {
  return {
    fullName: unquote(row.fullName),
    email: unquote(row.email),
    username: unquote(row.username),
    password: unquote(row.password),
    confirmPassword: unquote(row.confirmPassword),
  };
}

// ── Navigation & Actions ─────────────────────────────────────────────────────

Given("the guest is on the Client App home page", () => {
  clientHeader.visitHome();
});

Given("the guest opens the Client Registration page", () => {
  clientRegisterPage.visit();
});

When("the guest clicks the Register link in the Client header", () => {
  clientHeader.clickRegister();
});

When("the guest submits the registration form expecting validation error with:", (table: DataTable) => {
  const values = rowToFormValues(table.hashes()[0]);
  clientRegisterPage.fillForm(values);
  clientRegisterPage.submitExpectingClientValidation();
});

When("the guest submits the registration form to the server with:", (table: DataTable) => {
  const values = rowToFormValues(table.hashes()[0]);
  ensureAbsent(values.username, values.email).then(() => {
    clientRegisterPage.fillForm(values);
    clientRegisterPage.submitExpectingApiResponse();
  });
});

When(
  "the guest logs in on the Client Login page with username {string} and password {string}",
  (username: string, password: string) => {
    clientLoginPage.submitLogin(username, password);
  },
);

// ── Assertions ───────────────────────────────────────────────────────────────

Then("the Client Registration page should be displayed", () => {
  clientRegisterPage.heading().should("be.visible").and("have.text", "Create an account");
  clientRegisterPage.form().should("be.visible");
});

Then("all five mandatory registration fields should be displayed", () => {
  clientRegisterPage.fullNameField().should("be.visible");
  clientRegisterPage.emailField().should("be.visible");
  clientRegisterPage.usernameField().should("be.visible");
  clientRegisterPage.passwordField().should("be.visible");
  clientRegisterPage.confirmPasswordField().should("be.visible");
});

Then("the {string} link should be displayed", (expectedPrompt: string) => {
  clientRegisterPage
    .loginPromptSection()
    .should("be.visible")
    .invoke("text")
    .then((text) => {
      assert.strictEqual(text.replace(/\s+/g, " ").trim(), expectedPrompt, "login navigation prompt text");
    });
  clientRegisterPage.loginLink().should("be.visible").and("have.attr", "href", "/client/login");
});

Then("the registration error for {string} should be {string}", (field: string, expectedMessage: string) => {
  clientRegisterPage
    .fieldError(field as RegistrationField)
    .should("be.visible")
    .and("have.text", expectedMessage);
});

Then("the registration error for {string} should be {string} in red", (field: string, expectedMessage: string) => {
  clientRegisterPage
    .fieldError(field as RegistrationField)
    .should("be.visible")
    .and("have.text", expectedMessage)
    .and(($el) => {
      const color = getComputedStyle($el[0]).color;
      const match = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(color);
      assert.isNotNull(match, `expected RGB color for invalid feedback, got "${color}"`);
      const [, r, g, b] = match!.map(Number);
      assert.isAbove(r, 150, `expected red channel > 150 in "${color}"`);
      assert.isAbove(r, g + 80, `expected red channel to dominate green in "${color}"`);
      assert.isAbove(r, b + 80, `expected red channel to dominate blue in "${color}"`);
    });
});

Then("the Client Login form should be displayed without an active Client session", () => {
  clientLoginPage.heading().should("be.visible").and("have.text", "Login");
  clientLoginPage.form().should("be.visible");
  clientHeader.loginLink().should("be.visible");
  cy.window().then((win) => {
    assert.isNull(win.localStorage.getItem(CLIENT_UI_SESSION_KEY), "Client session should not be created automatically");
  });
});

Then(
  "the saved client account {string} should have full name {string} and email {string}",
  (username: string, expectedFullName: string, expectedEmail: string) => {
    loginAsAdmin()
      .then(({ token }) => adminUsersApi.list(token, { search: username, size: MAX_PAGE_SIZE }))
      .then((res) => {
        assert.strictEqual(res.status, 200, "admin lookup for registered client");
        const account = res.body.data?.content.find((u) => u.username === username);
        assert.isDefined(account, `expected saved account "${username}"`);
        assert.strictEqual(account?.fullName, expectedFullName, "trimmed full name saved");
        assert.strictEqual(account?.email, expectedEmail, "trimmed email saved");
      });
  },
);

Then("the Client header should display username {string}", (expectedUsername: string) => {
  clientHeader.username().should("be.visible").and("have.text", expectedUsername);
});
