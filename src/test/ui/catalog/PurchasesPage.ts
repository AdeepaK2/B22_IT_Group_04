// Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
// Page Object for My Purchases, /client/purchases (SRS 7.6).
// Locators are private and defined once; actions and element getters are public; no assertions here.

class PurchasesPage {
  private readonly path = "/client/purchases";
  private readonly alertText = '[data-testid="page-alert"] .alert-text';
  private readonly tableEl = '[data-testid="purchases-table"]';
  private readonly dataRows = '[data-testid="purchases-table"] tbody tr[data-id]';
  private readonly plantCell = ".purchase-plant";
  private readonly quantityCell = ".purchase-quantity";
  private readonly unitPriceCell = ".purchase-unit-price";
  private readonly totalCell = ".purchase-total";
  private readonly dateCell = ".purchase-date";

  visit(): void {
    cy.visit(this.path);
  }

  alertMessage(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.alertText);
  }

  table(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.tableEl);
  }

  rows(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.dataRows);
  }

  /** What each purchase row shows, in page order. */
  readRows($rows: JQuery<HTMLElement>): { plant: string; quantity: string; unitPrice: string; total: string }[] {
    const text = (row: HTMLElement, cell: string): string => row.querySelector(cell)?.textContent ?? "";
    return [...$rows].map((row) => ({
      plant: text(row, this.plantCell),
      quantity: text(row, this.quantityCell),
      unitPrice: text(row, this.unitPriceCell),
      total: text(row, this.totalCell),
    }));
  }

  dates(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(`${this.dataRows} ${this.dateCell}`);
  }
}

export const purchasesPage = new PurchasesPage();
