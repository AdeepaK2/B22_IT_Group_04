// Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
// Page Object for the Buy Plant page, /client/plants/{id}/buy (SRS 7.5).
// Locators are private and defined once; actions and element getters are public; no assertions here.

class BuyPlantPage {
  private readonly nameText = '[data-testid="buy-plant-name"]';
  private readonly unitPriceText = '[data-testid="buy-unit-price"]';
  private readonly availableStockText = '[data-testid="buy-available-stock"]';
  private readonly outOfStockBanner = '[data-testid="out-of-stock-message"]';
  private readonly quantityInput = '[data-testid="buy-quantity"]';
  private readonly quantityErrorText = '[data-testid="buy-quantity-error"]';
  private readonly totalPriceText = '[data-testid="buy-total-price"]';
  private readonly confirmBtn = '[data-testid="confirm-purchase"]';

  path(plantId: number): string {
    return `/client/plants/${plantId}/buy`;
  }

  visit(plantId: number): void {
    cy.visit(this.path(plantId));
  }

  /** Replaces the quantity; an empty string leaves the field empty. */
  enterQuantity(quantity: string): void {
    cy.get(this.quantityInput).clear();
    if (quantity !== "") {
      cy.get(this.quantityInput).type(quantity);
    }
  }

  confirm(): void {
    cy.get(this.confirmBtn).click();
  }

  doubleClickConfirm(): void {
    cy.get(this.confirmBtn).dblclick();
  }

  name(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.nameText);
  }

  unitPrice(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.unitPriceText);
  }

  availableStock(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.availableStockText);
  }

  outOfStockMessage(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.outOfStockBanner);
  }

  quantity(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.quantityInput);
  }

  quantityError(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.quantityErrorText);
  }

  totalPrice(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.totalPriceText);
  }

  confirmButton(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.confirmBtn);
  }
}

export const buyPlantPage = new BuyPlantPage();
