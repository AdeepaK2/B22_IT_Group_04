// Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
// Page Object for the public Plant Catalog, /client/plants (SRS 7.3).
// Locators are private and defined once; actions and element getters are public; no assertions here.

class CatalogPage {
  private readonly path = "/client/plants";
  private readonly searchInput = '[data-testid="catalog-search"]';
  private readonly searchButton = '[data-testid="catalog-search-button"]';
  private readonly categorySelect = '[data-testid="catalog-category-filter"]';
  private readonly sortSelect = '[data-testid="catalog-sort"]';
  private readonly resetButton = '[data-testid="catalog-reset-button"]';
  private readonly cards = '[data-testid="plant-grid"] .plant-card';
  /** Cards or the "No plants found" message: the page resets its filters until the first list is shown. */
  private readonly loaded = '[data-testid="plant-grid"] .plant-card, [data-testid="catalog-empty"]';
  private readonly plantName = ".plant-name";
  private readonly plantCategory = ".plant-category";
  private readonly plantPrice = ".plant-price";
  private readonly stockBadge = ".stock-badge";
  private readonly buyBtn = ".btn-buy";
  private readonly summaryLine = '[data-testid="list-summary"]';
  private readonly pagination = '[data-testid="pagination"]';

  visit(): void {
    cy.visit(this.path);
    cy.get(this.loaded);
  }

  reload(): void {
    cy.reload();
    cy.get(this.loaded);
  }

  searchWithButton(text: string): void {
    cy.get(this.searchInput).clear().type(text);
    cy.get(this.searchButton).click();
  }

  searchWithEnter(text: string): void {
    cy.get(this.searchInput).clear().type(`${text}{enter}`);
  }

  /** Selects an option by its visible text, e.g. "All Indoor" or "Succulents". */
  selectCategory(option: string): void {
    cy.get(this.categorySelect).select(option);
  }

  /** Selects an option by its visible text, e.g. "Price (high to low)". */
  selectSort(option: string): void {
    cy.get(this.sortSelect).select(option);
  }

  reset(): void {
    cy.get(this.resetButton).click();
  }

  goToPage(page: number): void {
    cy.get(this.pagination).contains("button", new RegExp(`^${page}$`)).click();
  }

  openDetails(plant: string): void {
    this.card(plant).find(this.plantName).click();
  }

  buy(plant: string): void {
    this.buyButton(plant).click();
  }

  allCards(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.cards);
  }

  /** Name and price shown on each card, in page order. */
  readCards($cards: JQuery<HTMLElement>): { name: string; price: string }[] {
    return [...$cards].map((card) => ({
      name: card.querySelector(this.plantName)?.textContent ?? "",
      price: card.querySelector(this.plantPrice)?.textContent ?? "",
    }));
  }

  category(plant: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.card(plant).find(this.plantCategory);
  }

  price(plant: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.card(plant).find(this.plantPrice);
  }

  badge(plant: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.card(plant).find(this.stockBadge);
  }

  buyButton(plant: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.card(plant).find(this.buyBtn);
  }

  summary(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.summaryLine);
  }

  searchField(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.searchInput);
  }

  selectedCategory(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.categorySelect).find("option:selected");
  }

  selectedSort(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.sortSelect).find("option:selected");
  }

  categoryOptions(): Cypress.Chainable<JQuery<HTMLOptionElement>> {
    return cy.get(this.categorySelect).find("option");
  }

  /** The options listed under one main category in the Category filter. */
  categoryGroupOptions(group: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.categorySelect).find(`optgroup[label="${group}"] option`);
  }

  private card(plant: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy
      .contains(`${this.cards} ${this.plantName}`, new RegExp(`^${Cypress._.escapeRegExp(plant)}$`))
      .closest(this.cards);
  }
}

export const catalogPage = new CatalogPage();
