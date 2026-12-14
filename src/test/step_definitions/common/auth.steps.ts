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
import { clientTokenFor } from "../../support/sales/salesData";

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

// Added by 224065F (Sales): logs in as a Client account the tests own (registered on first use), so a
// scenario does not depend on the seeded Client being active.
Given("the client {string} is authenticated with the API", (username: string) => {
  clientTokenFor(username).then((token) => {
    cy.wrap(token, { log: false }).as(CLIENT_TOKEN_ALIAS);
  });
});

Given("the admin is logged in to the Admin App", () => {
  loginAsAdmin().then((login) => {
    cy.wrap(login.token, { log: false }).as(ADMIN_TOKEN_ALIAS);
    startAdminUiSession(login);
  });
});
