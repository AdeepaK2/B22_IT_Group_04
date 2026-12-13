// Area: ADM – Admin Access, Dashboard & Users (owner: Lasitha).
// Minimal Page Object added by 224065F (Sales) for TC_UI_SALES_015 (a Guest is sent to Admin Login).
// Extend THIS class (username, password, Login button, errors …) – do not create another Admin Login page object.

class AdminLoginPage {
  readonly path = "/admin/login";
  private readonly headingText = '[data-testid="login-title"]';

  heading(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.headingText);
  }
}

export const adminLoginPage = new AdminLoginPage();
