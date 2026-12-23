// Area: ADM – Admin Access, Dashboard & Users (owner: Lasitha).
// Minimal Page Object added by 224065F (Sales) for TC_UI_SALES_001 (open Sales from the Dashboard).
// Extend THIS class (summary cards, links …) – do not create another Dashboard page object.

class DashboardPage {
  private readonly path = "/admin/dashboard";

  visit(): void {
    cy.visit(this.path);
  }
}

export const dashboardPage = new DashboardPage();
