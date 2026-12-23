// Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
// Page Object for purchase details and validation.

class BuyPlantPage {
  private readonly quantity = '[data-testid="buy-quantity"]';
  private readonly error = '[data-testid="buy-quantity-error"]';
  private readonly total = '[data-testid="buy-total-price"]';
  private readonly confirm = '[data-testid="confirm-purchase"]';
  private readonly available = '[data-testid="buy-available-stock"]';
  private readonly alert = '[data-testid="page-alert"]';

  visit(id: number): void { cy.visit(`/client/plants/${id}/buy`); }
  setQuantity(value: string): void { cy.get(this.quantity).clear().type(value); }
  clearQuantity(): void { cy.get(this.quantity).clear(); }
  confirmPurchase(): void { cy.get(this.confirm).click(); }
  doubleConfirmPurchase(): void { cy.get(this.confirm).dblclick(); }
  quantityInput(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(this.quantity); }
  errorText(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(this.error); }
  totalText(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(this.total); }
  confirmButton(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(this.confirm); }
  availableStock(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(this.available); }
  alertText(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(this.alert); }
}

export const buyPlantPage = new BuyPlantPage();
