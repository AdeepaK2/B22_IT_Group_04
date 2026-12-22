// Area: PLT – Plant Management (owner: Prakasan.R, 224152U).
// Page Object for the Add / Edit Plant page (SRS 6.4.2). setQuantity and save are shared with the Sales tests.
// Locators are private; actions and element getters are public; no assertions here.

export type PlantField = "name" | "category" | "price" | "quantity";

class PlantFormPage {
  readonly addPath = "/admin/plants/add";
  /** Matches only once the form is shown, so cy.get() waits for it without an assertion here. */
  private readonly loadedForm = '[data-testid="plant-form"]:visible';
  private readonly nameInput = '[data-testid="plant-name"]';
  private readonly categorySelect = '[data-testid="plant-category"]';
  private readonly priceInput = '[data-testid="plant-price"]';
  private readonly quantityInput = '[data-testid="plant-quantity"]';
  private readonly saveButton = '[data-testid="plant-save"]';

  editPath(id: number): string {
    return `/admin/plants/edit/${id}`;
  }

  /** The form is shown only after its data has loaded. */
  visitAdd(): void {
    cy.visit(this.addPath);
    cy.get(this.loadedForm);
  }

  visitEdit(id: number): void {
    cy.visit(this.editPath(id));
    cy.get(this.loadedForm);
  }

  private replaceText(locator: string, value: string): void {
    cy.get(locator).clear();
    if (value !== "") {
      cy.get(locator).type(value);
    }
  }

  setName(name: string): void {
    this.replaceText(this.nameInput, name);
  }

  selectCategory(category: string): void {
    cy.get(this.categorySelect).select(category);
  }

  setPrice(price: string): void {
    this.replaceText(this.priceInput, price);
  }

  /** The form is shown once the plant has loaded, so typing waits for it. */
  setQuantity(quantity: string): void {
    this.replaceText(this.quantityInput, quantity);
  }

  save(): void {
    cy.get(this.saveButton).click();
  }

  categoryOptions(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(`${this.categorySelect} option`);
  }

  categoryGroupOptions(group: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(`${this.categorySelect} optgroup[label="${group}"] option`);
  }

  fieldError(field: PlantField): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(`[data-testid="plant-${field}-error"]`);
  }
}

export const plantFormPage = new PlantFormPage();
