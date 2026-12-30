// Area: REG – Client Registration & Login (owner: Dinusha, 225034T).
// Page Object for the shared Client App header navigation bar (SRS 7.1).
// Locators are private and defined once; actions and element getters are public; no assertions here.
// plantsLink, myPurchasesLink and logoutButton are used by the Plant Catalog tests (SHP – Dinushi).

class ClientHeader {
  readonly homePath = "/client";

  private readonly bodyLoaded = "body:not(.d-none)";
  private readonly registerLinkEl = '[data-testid="header-register"]';
  private readonly loginLinkEl = '[data-testid="header-login"]';
  private readonly usernameText = '[data-testid="header-username"]';
  private readonly plantsLinkEl = '[data-testid="header-plants"]';
  private readonly myPurchasesLinkEl = '[data-testid="header-my-purchases"]';
  private readonly logoutButtonEl = '[data-testid="header-logout"]';

  visitHome(): void {
    cy.visit(this.homePath);
    cy.get(this.bodyLoaded);
  }

  clickRegister(): void {
    cy.get(this.registerLinkEl).click();
    cy.get(this.bodyLoaded);
  }

  registerLink(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.registerLinkEl);
  }

  loginLink(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.loginLinkEl);
  }

  username(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.usernameText);
  }

  plantsLink(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.plantsLinkEl);
  }

  myPurchasesLink(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.myPurchasesLinkEl);
  }

  logoutButton(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.logoutButtonEl);
  }
}

export const clientHeader = new ClientHeader();
