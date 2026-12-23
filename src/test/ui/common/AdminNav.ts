// Area: SHARED (all modules). The left navigation panel of every logged-in Admin page
// (/ui/admin/js/admin-layout.js). Added by 224065F (Sales). Locators live here once; no assertions.

class AdminNav {
  private readonly menuLinks = "#admin-menu a.nav-link";

  /** The menu entry with this label: "Dashboard", "Categories", "Plants", "Sales" or "Users". */
  link(label: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.contains(this.menuLinks, new RegExp(`^\\s*${Cypress._.escapeRegExp(label)}\\s*$`));
  }

  open(label: string): void {
    this.link(label).click();
  }
}

export const adminNav = new AdminNav();
