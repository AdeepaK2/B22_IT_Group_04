// Area: ADM – Admin Access, Dashboard & Users (owner: Lasitha, 224129G).
// Page Object for /admin/dashboard (SRS 6.2). Locators and actions only – no assertions here.
// Initial visit() stub was added by 224065F (Sales) and extended here.

class DashboardPage {
  readonly path = "/admin/dashboard";
  private readonly summaryApi = "/api/admin/dashboard/summary";

  private readonly headingText = '[data-testid="page-title"]';
  private readonly summaryCards = "#dashboard-cards";
  private readonly mainCategoriesValue = '[data-testid="dashboard-main-categories"]';
  private readonly subCategoriesValue = '[data-testid="dashboard-sub-categories"]';
  private readonly totalPlantsValue = '[data-testid="dashboard-total-plants"]';
  private readonly lowStockValue = '[data-testid="dashboard-low-stock"]';
  private readonly totalSalesValue = '[data-testid="dashboard-total-sales"]';
  private readonly totalRevenueValue = '[data-testid="dashboard-total-revenue"]';
  private readonly totalUsersValue = '[data-testid="dashboard-total-users"]';
  private readonly activeUsersValue = '[data-testid="dashboard-active-users"]';
  private readonly inactiveUsersValue = '[data-testid="dashboard-inactive-users"]';

  private readonly categoriesLink = '[data-testid="dashboard-link-categories"]';
  private readonly plantsLink = '[data-testid="dashboard-link-plants"]';
  private readonly salesLink = '[data-testid="dashboard-link-sales"]';
  private readonly usersLink = '[data-testid="dashboard-link-users"]';

  visit(): void {
    cy.intercept("GET", this.summaryApi).as("dashboardSummary");
    cy.visit(this.path);
    cy.wait("@dashboardSummary");
  }

  heading(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.headingText);
  }

  cards(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.summaryCards);
  }

  mainCategories(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.mainCategoriesValue);
  }

  subCategories(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.subCategoriesValue);
  }

  totalPlants(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.totalPlantsValue);
  }

  lowStockPlants(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.lowStockValue);
  }

  totalSales(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.totalSalesValue);
  }

  totalRevenue(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.totalRevenueValue);
  }

  totalUsers(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.totalUsersValue);
  }

  activeUsers(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.activeUsersValue);
  }

  inactiveUsers(): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy.get(this.inactiveUsersValue);
  }

  openLink(label: "View categories" | "View plants" | "View sales" | "View users"): void {
    const map: Record<typeof label, string> = {
      "View categories": this.categoriesLink,
      "View plants": this.plantsLink,
      "View sales": this.salesLink,
      "View users": this.usersLink,
    };
    cy.get(map[label]).click();
  }
}

export const dashboardPage = new DashboardPage();
