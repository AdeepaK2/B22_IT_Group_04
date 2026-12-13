// Area: SHARED (all modules). Browser-level UI steps – address, tab title, guest session and the Admin
// left navigation – defined ONCE here. Added by 224065F (Sales); reuse them, do not write another copy.

import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { dashboardPage } from "../../ui/admin/DashboardPage";
import { adminNav } from "../../ui/common/AdminNav";

Given("a guest with no Admin or Client login", () => {
  cy.clearAllLocalStorage();
  cy.clearAllSessionStorage();
  cy.clearAllCookies();
});

Given("the admin is on the Dashboard", () => {
  dashboardPage.visit();
});

When("the guest opens {string} directly", (path: string) => {
  cy.visit(path);
});

When("the admin opens {string} from the left navigation", (label: string) => {
  adminNav.open(label);
});

function assertPath(path: string): void {
  cy.location("pathname").should("eq", path);
}

Then("the browser should be on {string}", assertPath);

Then("the browser should be redirected to {string}", assertPath);

Then("the browser tab title should be {string}", (title: string) => {
  cy.title().should("eq", title);
});

Then("{string} should be highlighted in the left navigation", (label: string) => {
  adminNav.link(label).should("have.class", "active").and("have.attr", "aria-current", "page");
});
