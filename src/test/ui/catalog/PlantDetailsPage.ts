// Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
// Minimal Page Object added by 224110P (Category) for TC_UI_CAT_015 (category shown on Plant Details).
// Extend THIS class (price, stock badge, Buy button …) – do not create another Plant Details page object.

class PlantDetailsPage {
  private readonly pathPrefix = "/client/plants/";
  private readonly categoryText = '[data-testid="plant-category"]';
  private readonly nameText = '[data-testid="plant-name"]';
  private readonly priceText = '[data-testid="plant-price"]';
  private readonly stockBadge = '[data-testid="stock-badge"]';
  private readonly buyButton = '[data-testid="buy-button"]';
  private readonly backButton = '[data-testid="back-to-catalog"]';

  visit(plantId: number): void {
    cy.visit(`${this.pathPrefix}${plantId}`);
  }

  category(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.categoryText);
  }

  name(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(this.nameText); }
  price(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(this.priceText); }
  badge(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(this.stockBadge); }
  buy(): void { cy.get(this.buyButton).click(); }
  backToCatalog(): void { cy.get(this.backButton).click(); }
}

export const plantDetailsPage = new PlantDetailsPage();
