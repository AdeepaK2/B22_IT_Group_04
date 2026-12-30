// Area: CAT – Category Management (owner: Adeepa, 224110P).
// Page Object for the Admin Category List page /admin/categories (SRS 6.3.1).
// Locators are private and defined once; actions and element getters are public; no assertions here.

import { confirmDialog } from "@ui/common/ConfirmDialog";

class CategoryListPage {
  readonly path = "/admin/categories";

  private readonly searchInput = '[data-testid="category-search"]';
  private readonly searchButton = '[data-testid="category-search-button"]';
  private readonly tableRows = '[data-testid="categories-table"] tbody tr';
  private readonly nameCell = "td.category-name";
  private readonly parentCell = "td.category-parent";
  private readonly emptyListCell = '[data-testid="categories-empty"]';
  private readonly alertText = '[data-testid="page-alert"] .alert-text';
  /** Filled in only after the list has rendered, so it doubles as the "page loaded" signal. */
  private readonly loadedSummary = '[data-testid="list-summary"]:not(:empty)';

  private readonly listRequest = "categoryList";
  private readonly deleteRequest = "deleteCategory";

  private interceptList(): void {
    cy.intercept({ method: "GET", pathname: "/api/admin/categories" }).as(this.listRequest);
  }

  visit(): void {
    this.interceptList();
    cy.visit(this.path);
    cy.wait(`@${this.listRequest}`);
    cy.get(this.loadedSummary);
  }

  search(text: string): void {
    this.interceptList();
    cy.get(this.searchInput).clear().type(text);
    cy.get(this.searchButton).click();
    cy.wait(`@${this.listRequest}`);
  }

  /** Clicks Delete on the row and accepts the confirmation prompt, then waits for the list to reload. */
  deleteCategory(name: string): void {
    cy.intercept({ method: "DELETE", pathname: /^\/api\/admin\/categories\/\d+$/ }).as(this.deleteRequest);
    this.interceptList();
    confirmDialog.openWith(() => this.rowsNamed(name).find(`button[aria-label="Delete ${name}"]`).click());
    confirmDialog.confirm();
    cy.wait(`@${this.deleteRequest}`);
    cy.wait(`@${this.listRequest}`);
  }

  /** Rows whose Name column is exactly the given name. */
  rowsNamed(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy
      .get(this.tableRows)
      .filter((_, row) => row.querySelector(this.nameCell)?.textContent === name);
  }

  /** Rows with the given name AND the given text in the Parent column ("—" for a main category). */
  rowsNamedWithParent(name: string, parent: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy
      .get(this.tableRows)
      .filter(
        (_, row) =>
          row.querySelector(this.nameCell)?.textContent === name &&
          row.querySelector(this.parentCell)?.textContent === parent,
      );
  }

  /** "Showing 1–10 of 23 categories" */
  summary(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.loadedSummary);
  }

  categoryNameCells(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(`${this.tableRows} ${this.nameCell}`);
  }

  emptyListMessage(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.emptyListCell);
  }

  alertMessage(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.alertText);
  }
}

export const categoryListPage = new CategoryListPage();
