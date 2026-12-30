// Area: REG – Client Registration & Login (owner: Dinusha, 225034T).
// Page Object for the Client Registration page /client/register (SRS 7.2).
// Locators are private and defined once; actions and element getters are public; no assertions here.

export type RegistrationField = "fullName" | "email" | "username" | "password" | "confirmPassword";

export interface RegistrationFormValues {
  fullName?: string;
  email?: string;
  username?: string;
  password?: string;
  confirmPassword?: string;
}

class ClientRegisterPage {
  readonly path = "/client/register";

  private readonly bodyLoaded = "body:not(.d-none)";
  private readonly headingText = '[data-testid="register-title"]';
  private readonly registerForm = '[data-testid="register-form"]';
  private readonly alertBox = '[data-testid="register-alert"]';
  private readonly fullNameInput = '[data-testid="register-full-name"]';
  private readonly emailInput = '[data-testid="register-email"]';
  private readonly usernameInput = '[data-testid="register-username"]';
  private readonly passwordInput = '[data-testid="register-password"]';
  private readonly confirmPasswordInput = '[data-testid="register-confirm-password"]';
  private readonly submitButton = '[data-testid="register-submit"]';
  private readonly loginLinkEl = '[data-testid="login-link"]';

  private readonly errorLocators: Record<RegistrationField, string> = {
    fullName: '[data-testid="register-full-name-error"]',
    email: '[data-testid="register-email-error"]',
    username: '[data-testid="register-username-error"]',
    password: '[data-testid="register-password-error"]',
    confirmPassword: '[data-testid="register-confirm-password-error"]',
  };

  private readonly registerRequest = "clientRegisterRequest";

  visit(): void {
    cy.visit(this.path);
    cy.get(this.bodyLoaded);
  }

  private fillInput(selector: string, value: string | undefined, sensitive = false): void {
    cy.get(selector).clear();
    if (value !== undefined && value !== "") {
      cy.get(selector).type(value, { log: !sensitive, parseSpecialCharSequences: false });
    }
  }

  fillForm(values: RegistrationFormValues): void {
    this.fillInput(this.fullNameInput, values.fullName);
    this.fillInput(this.emailInput, values.email);
    this.fillInput(this.usernameInput, values.username);
    this.fillInput(this.passwordInput, values.password, true);
    this.fillInput(this.confirmPasswordInput, values.confirmPassword, true);
  }

  /** Submits the form when client-side validation is expected to block the API request. */
  submitExpectingClientValidation(): void {
    cy.get(this.submitButton).click();
  }

  /** Submits the form and waits for POST /api/client/public/auth/register to finish. */
  submitExpectingApiResponse(): void {
    cy.intercept({ method: "POST", pathname: "/api/client/public/auth/register" }).as(this.registerRequest);
    cy.get(this.submitButton).click();
    cy.wait(`@${this.registerRequest}`);
  }

  heading(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.headingText);
  }

  form(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.registerForm);
  }

  alert(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.alertBox);
  }

  fullNameField(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.fullNameInput);
  }

  emailField(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.emailInput);
  }

  usernameField(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.usernameInput);
  }

  passwordField(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.passwordInput);
  }

  confirmPasswordField(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.confirmPasswordInput);
  }

  loginLink(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.loginLinkEl);
  }

  loginPromptSection(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.loginLinkEl).parent();
  }

  fieldError(field: RegistrationField): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.errorLocators[field]);
  }
}

export const clientRegisterPage = new ClientRegisterPage();
