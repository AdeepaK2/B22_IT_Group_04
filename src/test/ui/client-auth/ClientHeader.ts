// Area: REG – Client Registration & Login (owner: Dinusha, 225034T).
// Page Object for the shared Client App header navigation bar (SRS 7.1).
// Locators are private and defined once; actions and element getters are public; no assertions here.

class ClientHeader {
  readonly homePath = "/client";

  private readonly bodyLoaded = "body:not(.d-none)";
  private readonly registerLinkEl = '[data-testid="header-register"]';
  private readonly loginLinkEl = '[data-testid="header-login"]';
  private readonly usernameText = '[data-testid="header-username"]';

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
}

export const clientHeader = new ClientHeader();
