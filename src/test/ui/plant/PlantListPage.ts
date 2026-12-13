// Area: PLT – Plant Management (owner: Prakasan.R, 224152U).
// Minimal Page Object added by 224065F (Sales): Sales UI test cases check a plant's stock on /admin/plants
// and set it from there. Extend THIS class (sorting, paging, delete …) – do not create another Plants list page.

class PlantListPage {
  readonly path = "/admin/plants";
  private readonly plantNameCells = '[data-testid="plants-table"] tbody tr[data-id] .plant-name';

  /** Opens the list already searched for the plant name, so the plant is on the first page. */
  visit(search = ""): void {
    cy.visit(search ? `${this.path}?search=${encodeURIComponent(search)}` : this.path);
  }

  private row(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.contains(this.plantNameCells, new RegExp(`^${Cypress._.escapeRegExp(name)}$`)).closest("tr[data-id]");
  }

  /** The number shown in the Quantity column (without the "Low" badge). */
  stock(name: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.row(name).find(".plant-quantity .quantity-value");
  }

  edit(name: string): void {
    this.row(name).find("a.btn-edit").click();
  }
}

export const plantListPage = new PlantListPage();
