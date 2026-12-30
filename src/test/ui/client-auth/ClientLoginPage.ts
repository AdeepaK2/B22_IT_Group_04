// Area: REG – Client Registration & Login (owner: Dinusha, 225034T).
// Page Object for the Client Login page /client/login (SRS 5, 7.1, 7.2).
// Locators are private and defined once; actions and element getters are public; no assertions here.

class ClientLoginPage {
  readonly path = "/client/login";

  private readonly bodyLoaded = "body:not(.d-none)";
  private readonly headingText = '[data-testid="login-title"]';
  private readonly alertBox = '[data-testid="login-alert"]';
  private readonly loginForm = '[data-testid="login-form"]';
  private readonly usernameInput = '[data-testid="login-username"]';
  private readonly passwordInput = '[data-testid="login-password"]';
  private readonly submitButton = '[data-testid="login-submit"]';
  private readonly loginRequest = "clientLoginRequest";

  visit(): void {
    cy.visit(this.path);
    cy.get(this.bodyLoaded);
  }

  enterUsername(username: string): void {
    cy.get(this.usernameInput).clear();
    if (username !== "") {
      cy.get(this.usernameInput).type(username);
    }
  }

  enterPassword(password: string): void {
    cy.get(this.passwordInput).clear();
    if (password !== "") {
      cy.get(this.passwordInput).type(password, { log: false });
    }
  }

  submitLogin(username: string, password: string): void {
    cy.intercept({ method: "POST", pathname: "/api/client/public/auth/login" }).as(this.loginRequest);
    this.enterUsername(username);
    this.enterPassword(password);
    cy.get(this.submitButton).click();
    cy.wait(`@${this.loginRequest}`);
  }

  heading(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.headingText);
  }

  alert(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.alertBox);
  }

  form(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.loginForm);
  }
}

export const clientLoginPage = new ClientLoginPage();
