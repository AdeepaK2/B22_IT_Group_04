// Area: CAT – Category Management (owner: Adeepa, 224110P).
// Page Object for the Add / Edit Category page (SRS 6.3.2):
//   /admin/categories/add  and  /admin/categories/edit/{id}  (same page, same locators).
// Locators are private and defined once; actions and element getters are public; no assertions here.

class CategoryFormPage {
  readonly addPath = "/admin/categories/add";
  private readonly editPathPrefix = "/admin/categories/edit/";

  private readonly nameInput = '[data-testid="category-name"]';
  private readonly nameErrorText = '[data-testid="category-name-error"]';
  private readonly parentSelect = '[data-testid="category-parent"]';
  private readonly parentErrorText = '[data-testid="category-parent-error"]';
  private readonly saveButton = '[data-testid="category-save"]';
  private readonly categoryForm = '[data-testid="category-form"]';
  /** The form card is revealed only after the category and the parent options have loaded. */
  private readonly loadedForm = '#form-card:not(.d-none) [data-testid="category-form"]';
  private readonly notFoundText = '[data-testid="category-not-found"]';
  private readonly backToCategoriesButton = '[data-testid="back-to-categories"]';

  editPath(id: number | string): string {
    return `${this.editPathPrefix}${id}`;
  }

  visitAdd(): void {
    cy.visit(this.addPath);
    cy.get(this.loadedForm);
  }

  /** Opens the Edit page of an existing category and waits until its values are filled in. */
  visitEdit(id: number): void {
    cy.visit(this.editPath(id));
    cy.get(this.loadedForm);
  }

  /** Opens an Edit URL without waiting for the form (the ID may not exist). */
  openEditUrl(id: string): void {
    cy.visit(this.editPath(id));
  }

  enterName(name: string): void {
    cy.get(this.nameInput).clear();
    if (name !== "") {
      cy.get(this.nameInput).type(name);
    }
  }

  selectParent(label: string): void {
    cy.get(this.parentSelect).select(label);
  }

  /** A native <select> list cannot be expanded by a script; focusing it is the user's "open". */
  openParentDropdown(): void {
    cy.get(this.parentSelect).focus();
  }

  save(): void {
    cy.get(this.saveButton).click();
  }

  nameError(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.nameErrorText);
  }

  parentError(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.parentErrorText);
  }

  parentOptions(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(`${this.parentSelect} option`);
  }

  form(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.categoryForm);
  }

  notFoundMessage(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.notFoundText);
  }

  backButton(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.backToCategoriesButton);
  }
}

export const categoryFormPage = new CategoryFormPage();
