// Area: SAL – Sales Management (owner: Nethmal, 224065F).
// Page Object for Sell Plant, /admin/sales/new (SRS 6.5.2): private locators + public actions.
// No assertions here – step definitions do the checking.

class SellPlantPage {
  private readonly path = "/admin/sales/new";
  private readonly breadcrumbSalesLink = 'nav[aria-label="breadcrumb"] a[href="/admin/sales"]';
  private readonly plantSelect = '[data-testid="sell-plant-select"]';
  private readonly plantHint = "#plant-hint";
  private readonly quantityInput = '[data-testid="sell-quantity"]';
  private readonly quantityErrorText = '[data-testid="sell-quantity-error"]';
  private readonly summaryBox = '[data-testid="sale-summary"]';
  private readonly sellButton = '[data-testid="sell-submit"]';
  private readonly cancelLink = '[data-testid="sell-cancel"]';

  visit(): void {
    cy.visit(this.path);
  }

  breadcrumbSales(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.breadcrumbSalesLink);
  }

  plantDropdown(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.plantSelect);
  }

  /** Every option, including the "Select a plant" placeholder, so it is never empty. */
  allOptions(): Cypress.Chainable<JQuery<HTMLOptionElement>> {
    return cy.get(this.plantSelect).find("option");
  }

  /** The plant options, without the "Select a plant" placeholder. */
  plantOptions(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.plantSelect).find('option:not([value=""])');
  }

  selectedPlant(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.plantSelect).find("option:selected");
  }

  plantHintText(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.plantHint);
  }

  quantity(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.quantityInput);
  }

  quantityError(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.quantityErrorText);
  }

  summary(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.summaryBox);
  }

  sell(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.sellButton);
  }

  /** Selects the option "{plant} (Stock: X)" – whatever the current stock is. */
  selectPlant(plant: string): void {
    const label = new RegExp(`^${Cypress._.escapeRegExp(plant)} \\(Stock: \\d+\\)$`);
    cy.contains(`${this.plantSelect} option`, label).then(($option) => {
      cy.get(this.plantSelect).select(String($option.val()));
    });
  }

  enterQuantity(quantity: string): void {
    cy.get(this.quantityInput).clear().type(quantity);
  }

  clickSell(): void {
    cy.get(this.sellButton).click();
  }

  clickCancel(): void {
    cy.get(this.cancelLink).click();
  }

  clickSalesBreadcrumb(): void {
    cy.get(this.breadcrumbSalesLink).click();
  }
}

export const sellPlantPage = new SellPlantPage();
