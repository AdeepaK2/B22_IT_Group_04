// Area: PLT – Plant Management (owner: Prakasan.R, 224152U).
// Page Object for /admin/plants (SRS 6.4.1). visit, stock and edit are shared with the Sales tests.
// Locators are private; actions and element getters are public; no assertions here.

import { confirmDialog } from "@ui/common/ConfirmDialog";

class PlantListPage {
  readonly path = "/admin/plants";
  private readonly table = '[data-testid="plants-table"]';
  private readonly plantNameCells = '[data-testid="plants-table"] tbody tr[data-id] .plant-name';
  private readonly searchInput = '[data-testid="plant-search"]';
  private readonly searchButton = '[data-testid="plant-search-button"]';
  private readonly categoryFilter = '[data-testid="plant-category-filter"]';
  private readonly emptyListCell = '[data-testid="plants-empty"]';
  private readonly alertText = '[data-testid="page-alert"] .alert-text';
  private readonly listRequest = "plantList";
  private readonly deleteRequest = "deletePlant";

  private interceptList(): void {
    cy.intercept({ method: "GET", pathname: "/api/admin/plants" }).as(this.listRequest);
  }

  /** Opens the list already searched for the plant name, so the plant is on the first page. */
  visit(search = ""): void {
    cy.visit(search ? `${this.path}?search=${encodeURIComponent(search)}` : this.path);
  }

  /** Opens the list and waits until the plants have been loaded. */
  open(): void {
    this.interceptList();
    this.visit();
    cy.wait(`@${this.listRequest}`);
  }

  search(text: string): void {
    this.interceptList();
    cy.get(this.searchInput).clear().type(text);
    cy.get(this.searchButton).click();
    cy.wait(`@${this.listRequest}`);
  }

  filterByCategory(option: string): void {
    this.interceptList();
    cy.get(this.categoryFilter).select(option);
    cy.wait(`@${this.listRequest}`);
  }

  row(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.contains(this.plantNameCells, new RegExp(`^${Cypress._.escapeRegExp(name)}$`)).closest("tr[data-id]");
  }

  nameCells(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.plantNameCells);
  }

  columnHeadings(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(`${this.table} thead th`);
  }

  price(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.row(name).find(".plant-price");
  }

  /** The number shown in the Quantity column (without the "Low" badge). */
  stock(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.row(name).find(".plant-quantity .quantity-value");
  }

  quantityCell(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.row(name).find(".plant-quantity");
  }

  subCategory(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.row(name).find(".category-sub");
  }

  mainCategory(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.row(name).find(".category-main");
  }

  edit(name: string): void {
    this.row(name).find("a.btn-edit").click();
  }

  /** Clicks Delete on the row and waits for the confirmation prompt. */
  clickDelete(name: string): void {
    confirmDialog.openWith(() => this.row(name).find("button.btn-delete").click());
  }

  confirmDelete(): void {
    cy.intercept({ method: "DELETE", pathname: /^\/api\/admin\/plants\/\d+$/ }).as(this.deleteRequest);
    this.interceptList();
    confirmDialog.confirm();
    cy.wait(`@${this.deleteRequest}`);
    cy.wait(`@${this.listRequest}`);
  }

  emptyListMessage(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.emptyListCell);
  }

  alertMessage(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.alertText);
  }
}

export const plantListPage = new PlantListPage();
