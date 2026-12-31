// Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
// Page Object for the public Plant Details page, /client/plants/{id} (SRS 7.4).
// visit() and category() were first added by 224110P (Category) for TC_UI_CAT_015.

class PlantDetailsPage {
  private readonly pathPrefix = "/client/plants/";
  private readonly categoryText = '[data-testid="plant-category"]';
  private readonly nameText = '[data-testid="plant-name"]';
  private readonly priceText = '[data-testid="plant-price"]';
  private readonly stockBadge = '[data-testid="stock-badge"]';
  private readonly buyBtn = '[data-testid="buy-button"]';
  private readonly backLink = '[data-testid="back-to-catalog"]';

  visit(plantId: number): void {
    cy.visit(`${this.pathPrefix}${plantId}`);
  }

  backToCatalog(): void {
    cy.get(this.backLink).click();
  }

  category(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.categoryText);
  }

  name(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.nameText);
  }

  price(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.priceText);
  }

  badge(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.stockBadge);
  }

  buyButton(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.buyBtn);
  }
}

export const plantDetailsPage = new PlantDetailsPage();
