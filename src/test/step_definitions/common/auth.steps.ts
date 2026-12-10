// Area: SHARED (all modules). Login preconditions – defined ONCE here. Reuse these steps;
// never write another "admin is logged in" step in a module folder (duplicate step definitions lose marks).

import { Given } from "@badeball/cypress-cucumber-preprocessor";
import {
  ADMIN_TOKEN_ALIAS,
  CLIENT_TOKEN_ALIAS,
  loginAsAdmin,
  loginAsClient,
  startAdminUiSession,
} from "../../support/common/auth";

Given("the admin is authenticated with the API", () => {
  loginAsAdmin().then((login) => {
    cy.wrap(login.token, { log: false }).as(ADMIN_TOKEN_ALIAS);
  });
});

Given("the client is authenticated with the API", () => {
  loginAsClient().then((login) => {
    cy.wrap(login.token, { log: false }).as(CLIENT_TOKEN_ALIAS);
  });
});

Given("the admin is logged in to the Admin App", () => {
  loginAsAdmin().then((login) => {
    cy.wrap(login.token, { log: false }).as(ADMIN_TOKEN_ALIAS);
    startAdminUiSession(login);
  });
});
