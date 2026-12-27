// Area: REG – Client Registration & Login (owner: Dinusha).
// Minimal Page Object added by 224129G (Admin) for TC_UI_ADMIN_16 (deactivated Client is sent to Client Login).
// Extend THIS class (username, password, Login button, errors …) – do not create another Client Login page object.

class ClientLoginPage {
  readonly path = "/client/login";
  private readonly headingText = '[data-testid="login-title"]';
  private readonly alertBox = '[data-testid="login-alert"]';

  heading(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.headingText);
  }

  alert(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.alertBox);
  }
}

export const clientLoginPage = new ClientLoginPage();
