// Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
// Page Object for the authenticated Client purchase history.

class PurchasesPage {
  private readonly table = '[data-testid="purchases-table"]';
  private readonly empty = '[data-testid="purchases-empty"]';
  private readonly browse = '[data-testid="browse-plants"]';
  private readonly summary = '[data-testid="list-summary"]';

  visit(): void { cy.visit('/client/purchases'); }
  rows(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(`${this.table} tbody tr[data-id]`); }
  rowFor(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.contains(`${this.table} tbody .purchase-plant`, new RegExp(`^${Cypress._.escapeRegExp(name)}$`)).closest('tr[data-id]');
  }
  emptyState(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(this.empty); }
  browsePlants(): void { cy.get(this.browse).click(); }
  summaryText(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(this.summary); }
  headings(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(`${this.table} thead th`); }
}

export const purchasesPage = new PurchasesPage();
