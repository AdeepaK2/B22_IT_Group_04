// Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
// Minimal Page Object added by 224110P (Category) for TC_UI_CAT_015 (category shown on Plant Details).
// Extend THIS class (price, stock badge, Buy button …) – do not create another Plant Details page object.

class PlantDetailsPage {
  private readonly pathPrefix = "/client/plants/";
  private readonly categoryText = '[data-testid="plant-category"]';

  visit(plantId: number): void {
    cy.visit(`${this.pathPrefix}${plantId}`);
  }

  category(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.categoryText);
  }
}

export const plantDetailsPage = new PlantDetailsPage();
