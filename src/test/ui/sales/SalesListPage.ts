// Area: SAL – Sales Management (owner: Nethmal, 224065F).
// Page Object for the Admin Sales list, /admin/sales (SRS 6.5.1): private locators + public actions.
// No assertions here – step definitions do the checking.

/** What one row of the Sales table shows. */
export interface SalesRow {
  id: number;
  plant: string;
  quantity: string;
  totalPrice: string;
  soldDate: string;
  customer: string;
  /** true when the customer is shown as the grey "Admin" badge, false for a Client username. */
  adminBadge: boolean;
  /** Labels of the buttons in the Actions cell, e.g. ["Delete"]. */
  actions: string[];
}

/** Height of a header's content compared with one line of its text. */
export interface HeaderLayout {
  label: string;
  contentHeight: number;
  lineHeight: number;
}

const text = (element: Element | null): string => (element?.textContent ?? "").replace(/\s+/g, " ").trim();

class SalesListPage {
  private readonly path = "/admin/sales";
  private readonly sellPlantLink = '[data-testid="sell-plant"]';
  private readonly alertBox = '[data-testid="page-alert"]';
  private readonly alertText = '[data-testid="page-alert"] .alert-text';
  private readonly searchInput = '[data-testid="sale-search"]';
  private readonly customerTypeSelect = '[data-testid="sale-customer-type"]';
  private readonly soldFromInput = '[data-testid="sale-sold-from"]';
  private readonly soldToInput = '[data-testid="sale-sold-to"]';
  private readonly soldToErrorText = '[data-testid="sale-sold-to-error"]';
  private readonly searchButton = '[data-testid="sale-search-button"]';
  private readonly resetButton = '[data-testid="sale-reset-button"]';
  private readonly table = '[data-testid="sales-table"]';
  private readonly headerCells = '[data-testid="sales-table"] thead th';
  private readonly tableBodyRows = "#sales-body";
  private readonly dataRows = '#sales-body tr[data-id]';
  /** Data rows, or the "No sales found" cell – i.e. anything but the "Loading…" placeholder. */
  private readonly loadedRows = '#sales-body tr[data-id], #sales-body [data-testid="sales-empty"]';
  private readonly emptyRow = '[data-testid="sales-empty"]';
  private readonly summaryText = '[data-testid="list-summary"]';
  private readonly paginationNav = '[data-testid="pagination"]';
  private readonly pageButtons = '[data-testid="pagination"] button.page-link';

  visit(query = ""): void {
    cy.visit(query ? `${this.path}?${query}` : this.path);
  }

  reload(): void {
    cy.reload();
  }

  sellPlantButton(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.sellPlantLink);
  }

  openSellPlant(): void {
    cy.get(this.sellPlantLink).click();
  }

  alertMessage(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.alertText);
  }

  /** The alert area above the filters; empty when no message is shown. */
  alertArea(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.alertBox);
  }

  /** The table body: "Loading…" until the list request answers, then rows or a message row. */
  tableBody(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.tableBodyRows);
  }

  // ---- filters ----

  search(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.searchInput);
  }

  /** Types the query and clicks Search. */
  searchWithButton(query: string): void {
    cy.get(this.searchInput).clear().type(query);
    cy.get(this.searchButton).click();
  }

  customerType(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.customerTypeSelect);
  }

  customerTypeOptions(): Cypress.Chainable<JQuery<HTMLOptionElement>> {
    return cy.get(this.customerTypeSelect).find("option");
  }

  selectedCustomerType(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.customerTypeSelect).find("option:selected");
  }

  /** Picks an option by its visible label ("All", "Admin", "Client"). */
  selectCustomerType(label: string): void {
    cy.get(this.customerTypeSelect).select(label);
  }

  soldFrom(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.soldFromInput);
  }

  soldTo(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.soldToInput);
  }

  soldToError(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.soldToErrorText);
  }

  /** Date pickers take yyyy-MM-dd; an empty value clears the field. */
  setSoldFrom(date: string): void {
    this.setDate(this.soldFromInput, date);
  }

  setSoldTo(date: string): void {
    this.setDate(this.soldToInput, date);
  }

  private setDate(locator: string, date: string): void {
    cy.get(locator).clear();
    if (date) {
      cy.get(locator).type(date);
    }
  }

  clickSearch(): void {
    cy.get(this.searchButton).click();
  }

  clickReset(): void {
    cy.get(this.resetButton).click();
  }

  // ---- table ----

  salesTable(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.table);
  }

  headers(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.headerCells);
  }

  header(label: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.contains(this.headerCells, new RegExp(`^\\s*${Cypress._.escapeRegExp(label)}\\s*$`));
  }

  /** The ↑ / ↓ arrow of a sortable header. */
  sortArrow(label: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.header(label).find(".sort-icon");
  }

  /** The sort button and arrow of a header – none for Customer and Actions. */
  sortControls(label: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.header(label).find("button.sort-link, .sort-icon");
  }

  /** Reads how tall each header's content is (pass the result of headers()). */
  readHeaderLayout($headers: JQuery<HTMLElement>): HeaderLayout[] {
    return $headers.toArray().map((th) => {
      const style = (th.ownerDocument.defaultView as Window).getComputedStyle(th);
      const lineHeight = Number.parseFloat(style.lineHeight) || Number.parseFloat(style.fontSize) * 1.2;
      const padding = Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom);
      return { label: text(th), contentHeight: th.clientHeight - padding, lineHeight };
    });
  }

  /** true when the element is fully inside the visible part of the box (left to right). */
  isHorizontallyInside(element: HTMLElement, box: HTMLElement): boolean {
    const inner = element.getBoundingClientRect();
    const outer = box.getBoundingClientRect();
    return inner.left >= outer.left - 1 && inner.right <= outer.right + 1;
  }

  scrollTableToEnd(): void {
    this.tableScroller().scrollTo("right");
  }

  clickHeader(label: string): void {
    this.header(label).then(($th) => {
      const sortButton = $th.find("button.sort-link");
      cy.wrap(sortButton.length > 0 ? sortButton : $th).click();
    });
  }

  /** The horizontally scrollable box around the table. */
  tableScroller(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.table).parent();
  }

  /** Waits until the list has loaded; yields the data rows, or the "No sales found" cell. Read with readRows(). */
  rows(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.loadedRows);
  }

  row(saleId: number): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(`${this.dataRows}[data-id="${saleId}"]`);
  }

  deleteButton(saleId: number): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.row(saleId).find("button.btn-delete");
  }

  /** Reads the data rows of the Sales table (pass the result of rows()); an empty list gives []. */
  readRows($rows: JQuery<HTMLElement>): SalesRow[] {
    return $rows.filter("tr[data-id]").toArray().map((row) => ({
      id: Number(row.dataset.id),
      plant: text(row.querySelector(".sale-plant")),
      quantity: text(row.querySelector(".sale-quantity")),
      totalPrice: text(row.querySelector(".sale-total")),
      soldDate: text(row.querySelector(".sale-date")),
      customer: text(row.querySelector(".sale-customer")),
      adminBadge: row.querySelector(".sale-customer .badge.text-bg-secondary.customer-admin") !== null,
      actions: Array.from(row.querySelectorAll("td:last-child button")).map((button) => text(button)),
    }));
  }

  emptyMessage(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.emptyRow);
  }

  summary(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.summaryText);
  }

  pagination(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.paginationNav);
  }

  /** Labels of the pagination buttons, e.g. ["Previous", "1", "2", "Next"]. */
  paginationButtons(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.pageButtons);
  }

  /** Clicks a pagination button by its label: "Previous", "Next" or a page number. */
  goToPage(label: string): void {
    cy.contains(this.pageButtons, new RegExp(`^${Cypress._.escapeRegExp(label)}$`)).click();
  }
}

export const salesListPage = new SalesListPage();
