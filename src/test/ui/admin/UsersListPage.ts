// Area: ADM – Admin Access, Dashboard & Users (owner: Lasitha, 224129G).
// Page Object for /admin/users (SRS 6.6). Locators and actions only – no assertions here.

import { confirmDialog } from "@ui/common/ConfirmDialog";

export type UserSortField = "username" | "registeredDate";

class UsersListPage {
  readonly path = "/admin/users";
  private readonly usersApiPattern = "/api/admin/users*";

  private readonly headingText = '[data-testid="page-title"]';
  private readonly pageAlert = '[data-testid="page-alert"]';
  private readonly searchField = '[data-testid="user-search"]';
  private readonly statusDropdown = '[data-testid="user-status-filter"]';
  private readonly searchBtn = '[data-testid="user-search-button"]';
  private readonly resetBtn = '[data-testid="user-reset-button"]';
  private readonly tableBodyRows = "#users-body tr";
  private readonly emptyRowCell = '[data-testid="users-empty"]';
  private readonly listSummary = '[data-testid="list-summary"]';

  private waitForList(action: () => void): void {
    cy.intercept("GET", this.usersApiPattern).as("usersList");
    action();
    cy.wait("@usersList");
  }

  visit(): void {
    this.waitForList(() => cy.visit(this.path));
  }

  heading(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.headingText);
  }

  alert(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.pageAlert);
  }

  statusFilter(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.statusDropdown);
  }

  emptyMessage(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.emptyRowCell);
  }

  summary(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.listSummary);
  }

  rows(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.tableBodyRows);
  }

  search(term: string): void {
    this.waitForList(() => {
      cy.get(this.searchField).clear();
      if (term.length > 0) {
        cy.get(this.searchField).type(term);
      }
      cy.get(this.searchBtn).click();
    });
  }

  resetFilters(): void {
    this.waitForList(() => cy.get(this.resetBtn).click());
  }

  selectStatus(status: "ALL" | "ACTIVE" | "INACTIVE"): void {
    this.waitForList(() => cy.get(this.statusDropdown).select(status));
  }

  clickSortHeader(field: UserSortField): void {
    this.waitForList(() => cy.get(`#users-table th[data-sort="${field}"]`).click());
  }

  rowFor(username: string): Cypress.Chainable<JQuery<HTMLTableRowElement>> {
    const exact = new RegExp(String.raw`^\s*${Cypress._.escapeRegExp(username)}\s*$`);
    return cy.contains("#users-body td.user-username", exact).closest("tr");
  }

  statusBadgeFor(username: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return this.rowFor(username).find("td.user-status .badge");
  }

  actionButtonFor(username: string): Cypress.Chainable<JQuery<HTMLButtonElement>> {
    return this.rowFor(username).find("button");
  }

  openDeactivateDialogFor(username: string): void {
    confirmDialog.openWith(() => {
      this.rowFor(username).find("button.btn-deactivate").click();
    });
  }

  confirmDeactivate(): void {
    cy.intercept("PATCH", "/api/admin/users/*/deactivate").as("deactivateUser");
    cy.intercept("GET", this.usersApiPattern).as("usersReload");
    confirmDialog.confirm();
    cy.wait("@deactivateUser");
    cy.wait("@usersReload");
  }

  cancelDeactivate(): void {
    let hidden: Promise<void> = Promise.resolve();
    cy.document({ log: false }).then((doc) => {
      hidden = new Promise((resolve) => {
        doc.addEventListener("hidden.bs.modal", () => resolve(), { once: true });
      });
    });
    confirmDialog.cancel();
    cy.then(() => cy.wrap(hidden, { log: false }));
  }

  reload(): void {
    this.waitForList(() => cy.reload());
  }

  activateUser(username: string): void {
    cy.intercept("PATCH", "/api/admin/users/*/activate").as("activateUser");
    cy.intercept("GET", this.usersApiPattern).as("usersReload");
    this.rowFor(username).find("button.btn-activate").click();
    cy.wait("@activateUser");
    cy.wait("@usersReload");
  }

  visibleUsernames(): Cypress.Chainable<string[]> {
    return cy.get("#users-body td.user-username").then(($cells) =>
      Cypress._.map($cells, (el) => el.textContent?.trim() ?? ""),
    );
  }

  visibleRegisteredTimestamps(): Cypress.Chainable<string[]> {
    return cy.get("#users-body td.user-registered").then(($cells) =>
      Cypress._.map($cells, (el) => el.getAttribute("title") ?? ""),
    );
  }

  visibleStatuses(): Cypress.Chainable<string[]> {
    return cy.get("#users-body td.user-status .badge").then(($badges) =>
      Cypress._.map($badges, (el) => el.textContent?.trim() ?? ""),
    );
  }
}

export const usersListPage = new UsersListPage();
