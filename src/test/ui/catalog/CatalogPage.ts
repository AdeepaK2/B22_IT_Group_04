// Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
// Page Object for the public plant catalog. Assertions stay in step definitions.

class CatalogPage {
  private readonly searchInput = '[data-testid="catalog-search"]';
  private readonly searchButton = '[data-testid="catalog-search-button"]';
  private readonly categorySelect = '[data-testid="catalog-category-filter"]';
  private readonly sortSelect = '[data-testid="catalog-sort"]';
  private readonly resetButton = '[data-testid="catalog-reset-button"]';
  private readonly grid = '[data-testid="plant-grid"]';
  private readonly cards = '.plant-card';
  private readonly summary = '[data-testid="list-summary"]';
  private readonly pagination = '[data-testid="pagination"]';

  visit(): void { cy.visit('/client/plants'); }
  search(value: string, submitWithEnter = false): void {
    cy.get(this.searchInput).clear().type(value);
    if (submitWithEnter) cy.get(this.searchInput).type('{enter}');
    else cy.get(this.searchButton).click();
  }
  selectCategory(value: string): void { cy.get(this.categorySelect).select(value); }
  selectSort(value: string): void { cy.get(this.sortSelect).select(value); }
  reset(): void { cy.get(this.resetButton).click(); }
  cardsList(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(`${this.grid} ${this.cards}`); }
  card(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.contains(`${this.cards} .plant-name`, new RegExp(`^${Cypress._.escapeRegExp(name)}$`)).closest(this.cards);
  }
  names(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(`${this.cards} .plant-name`); }
  summaryText(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(this.summary); }
  paginationNav(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(this.pagination); }
  searchValue(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(this.searchInput); }
  categoryValue(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(this.categorySelect); }
  sortValue(): Cypress.Chainable<JQuery<HTMLElement>> { return cy.get(this.sortSelect); }
  goToPage(page: number): void { cy.get(this.pagination).contains('a,button', String(page)).click(); }
  nextPage(): void { cy.get(this.pagination).contains('a,button', 'Next').click(); }
}

export const catalogPage = new CatalogPage();
