// Area: ADM – Admin Access, Dashboard & Users (owner: Lasitha, 224129G).
// Step definitions for Admin Access, Dashboard & User Management UI tests (SRS 6.2, 6.6).
// Assertions live here; Page Objects only provide locators and actions.

import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { findUserByUsername, listAllClientUsers, setUserStatus } from "@support/admin/adminUserData";
import { addClientUiSession, adminToken, loginAsClient } from "@support/common/auth";
import { adminLoginPage } from "@ui/admin/AdminLoginPage";
import { dashboardPage } from "@ui/admin/DashboardPage";
import { usersListPage } from "@ui/admin/UsersListPage";
import { categoryListPage } from "@ui/category/CategoryListPage";
import { clientHeader } from "@ui/client-auth/ClientHeader";
import { clientLoginPage } from "@ui/client-auth/ClientLoginPage";
import { confirmDialog } from "@ui/common/ConfirmDialog";
import { plantListPage } from "@ui/plant/PlantListPage";
import { salesListPage } from "@ui/sales/SalesListPage";

const TWO_DECIMAL_MONEY = /^\d{1,3}(,\d{3})*\.\d{2}$/;
const COUNT_REGEX = /^\d{1,3}(,\d{3})*$/;

/** Reads the numbers shown on the Dashboard now, so they can be compared after leaving the page. */
function displayedCounts<K extends string>(
  elements: Record<K, () => Cypress.Chainable<JQuery<HTMLElement>>>,
): Cypress.Chainable<Record<K, number>> {
  const counts = {} as Record<K, number>;
  (Object.keys(elements) as K[]).forEach((name) => {
    elements[name]()
      .should(($value) => assert.match($value.text().trim(), COUNT_REGEX, `${name} on the Dashboard`))
      .then(($value) => {
        counts[name] = Number($value.text().replace(/,/g, ""));
      });
  });
  return cy.wrap(counts, { log: false });
}

// ── Preconditions & Navigation ───────────────────────────────────────────────

When("the admin visits the Admin Dashboard", () => {
  dashboardPage.visit();
});

When(
  "the admin clicks the {string} Dashboard link",
  (label: "View categories" | "View plants" | "View sales" | "View users") => {
    dashboardPage.openLink(label);
  },
);

Given("the admin opens the Users Management page", () => {
  usersListPage.visit();
});

When("the admin searches users for {string}", (term: string) => {
  usersListPage.search(term);
});

When("the admin resets user filters and searches users for {string}", (term: string) => {
  usersListPage.resetFilters();
  usersListPage.search(term);
});

When("the admin filters users by status {string}", (status: "ALL" | "ACTIVE" | "INACTIVE") => {
  usersListPage.selectStatus(status);
});

When("the admin sorts the users table by {string}", (column: string) => {
  const field = column === "Username" ? "username" : "registeredDate";
  usersListPage.clickSortHeader(field);
});

Given("user {string} is deactivated in the background via API", (username: string) => {
  adminToken().then((token) =>
    findUserByUsername(token, username).then((user) => setUserStatus(token, user, "INACTIVE")),
  );
});

Given("dedicated client {string} has an active Client App browser session", (username: string) => {
  loginAsClient(username).then((login) => {
    clientHeader.visitHome();
    addClientUiSession(login);
  });
});

When("the admin clicks Deactivate for user {string}", (username: string) => {
  usersListPage.openDeactivateDialogFor(username);
});

When("the admin confirms user deactivation", () => {
  usersListPage.confirmDeactivate();
});

When("the admin cancels user deactivation", () => {
  usersListPage.cancelDeactivate();
});

When("the admin clicks Activate for user {string}", (username: string) => {
  usersListPage.activateUser(username);
});

When("the Client navigates to {string}", (path: string) => {
  cy.visit(path);
});

// ── Assertions ───────────────────────────────────────────────────────────────

Then("the Admin Login heading should be displayed and Dashboard content should be absent", () => {
  adminLoginPage.heading().should("be.visible").and("contain.text", "Admin Login");
  dashboardPage.cards().should("not.exist");
});

Then("the Admin page heading should be {string}", (expected: string) => {
  // Every Admin page shows its title in the same element.
  dashboardPage.heading().should("be.visible").and("have.text", expected);
});

Then(
  "the Dashboard summary cards should display Categories, Plants, Sales with 2-decimal revenue, and Client Users metrics",
  () => {
    dashboardPage.mainCategories().invoke("text").should("match", COUNT_REGEX);
    dashboardPage.subCategories().invoke("text").should("match", COUNT_REGEX);
    dashboardPage.totalPlants().invoke("text").should("match", COUNT_REGEX);
    dashboardPage.lowStockPlants().invoke("text").should("match", COUNT_REGEX);
    dashboardPage.totalSales().invoke("text").should("match", COUNT_REGEX);
    dashboardPage.totalRevenue().invoke("text").should("match", TWO_DECIMAL_MONEY);
    dashboardPage.totalUsers().invoke("text").should("match", COUNT_REGEX);
    dashboardPage.activeUsers().invoke("text").should("match", COUNT_REGEX);
    dashboardPage.inactiveUsers().invoke("text").should("match", COUNT_REGEX);
  },
);

Then("the Dashboard should display {int} main categories and {int} sub-categories", (main: number, sub: number) => {
  dashboardPage.mainCategories().should("have.text", String(main));
  dashboardPage.subCategories().should("have.text", String(sub));
});

Then("the Dashboard should display {int} total plants and {int} low-stock plants", (total: number, low: number) => {
  dashboardPage.totalPlants().should("have.text", String(total));
  dashboardPage.lowStockPlants().should("have.text", String(low));
});

Then("the Dashboard should display {int} total sales and total revenue {string}", (total: number, revenue: string) => {
  dashboardPage.totalSales().should("have.text", String(total));
  dashboardPage.totalRevenue().should("have.text", revenue);
});

Then(
  "the Dashboard counts should match the Categories, Plants, Sales, and Users list pages excluding Admin accounts",
  () => {
    displayedCounts({
      mainCategories: () => dashboardPage.mainCategories(),
      subCategories: () => dashboardPage.subCategories(),
      plants: () => dashboardPage.totalPlants(),
      sales: () => dashboardPage.totalSales(),
      users: () => dashboardPage.totalUsers(),
      activeUsers: () => dashboardPage.activeUsers(),
      inactiveUsers: () => dashboardPage.inactiveUsers(),
    }).then((dashboard) => {
      categoryListPage.visit();
      const categories = dashboard.mainCategories + dashboard.subCategories;
      categoryListPage.summary().should("contain.text", `of ${categories} categories`);

      plantListPage.open();
      plantListPage.summary().should("contain.text", `of ${dashboard.plants} plants`);

      salesListPage.visit();
      salesListPage.summary().should("contain.text", `of ${dashboard.sales} sales`);

      usersListPage.visit();
      usersListPage.summary().should("contain.text", `of ${dashboard.users} `);

      adminToken()
        .then((token) => listAllClientUsers(token))
        .then((users) => {
          const adminUsername: string = Cypress.expose("adminUser");
          const withStatus = (status: string): number => users.filter((user) => user.status === status).length;
          assert.isFalse(
            users.some((u) => u.username.toLowerCase() === adminUsername.toLowerCase() || u.role === "ADMIN"),
            "Admin accounts must be excluded from Client Users",
          );
          assert.strictEqual(dashboard.users, users.length, "Dashboard total users matches Users list");
          assert.strictEqual(dashboard.activeUsers, withStatus("ACTIVE"), "Dashboard active users matches Users list");
          assert.strictEqual(dashboard.inactiveUsers, withStatus("INACTIVE"), "Dashboard inactive users matches Users list");
        });
    });
  },
);

Then(
  "the users table should be sorted by {string} {word}",
  (column: string, direction: string) => {
    assert.include(["ascending", "descending"], direction, "sort direction in the feature file");
    const byName = column === "Username";
    const cells = byName ? usersListPage.usernameCells() : usersListPage.registeredCells();
    // should() repeats the check until the rows are redrawn after a sort.
    cells.should(($cells) => {
      const values = Cypress._.map($cells, (el) => (byName ? el.innerText.trim().toLowerCase() : el.title));
      assert.isAbove(values.length, 1, "expected multiple users to verify sort order");
      const sorted = [...values].sort((a, b) => (byName ? a.localeCompare(b) : Date.parse(a) - Date.parse(b)));
      if (direction === "descending") sorted.reverse();
      assert.deepEqual(values, sorted, `users sorted by ${column} (${direction})`);
    });
  },
);

Then("user {string} should be visible in the users table", (username: string) => {
  usersListPage.rowFor(username).should("be.visible");
});

Then("the users table should show the empty state message {string}", (message: string) => {
  usersListPage.emptyMessage().should("be.visible").and("have.text", message);
  usersListPage.usernameCells().should("not.exist");
});

Then("the user status filter should default to {string}", (expectedValue: string) => {
  usersListPage.statusFilter().should("have.value", expectedValue);
});

Then("every visible user in the users table should have status badge {string}", (expectedBadge: string) => {
  usersListPage.statusBadges().should(($badges) => {
    const statuses = Cypress._.map($badges, (el) => el.textContent?.trim() ?? "");
    assert.isAbove(statuses.length, 0, `expected at least one user with status "${expectedBadge}"`);
    statuses.forEach((status) => {
      assert.strictEqual(status, expectedBadge, "visible user status badge");
    });
  });
});

Then("the user confirmation dialog should ask {string}", (expectedPrompt: string) => {
  confirmDialog.message().should("be.visible").and("have.text", expectedPrompt);
});

Then("the user confirmation dialog should be closed", () => {
  confirmDialog.dialog().should("not.be.visible");
});

Then("no user confirmation dialog should be visible", () => {
  confirmDialog.openDialog().should("not.exist");
});

Then("the Users page alert should display {string}", (expectedMessage: string) => {
  usersListPage.alert().should("be.visible").and("contain.text", expectedMessage);
});

Then(
  "user {string} should show a grey {string} badge and an {string} button",
  (username: string, badgeText: string, buttonText: string) => {
    usersListPage
      .statusBadgeFor(username)
      .should("be.visible")
      .and("have.text", badgeText)
      .and("have.class", "status-inactive");
    usersListPage.actionButtonFor(username).should("be.visible").and("contain.text", buttonText);
  },
);

Then(
  "user {string} should show a green {string} badge and a {string} button",
  (username: string, badgeText: string, buttonText: string) => {
    usersListPage
      .statusBadgeFor(username)
      .should("be.visible")
      .and("have.text", badgeText)
      .and("have.class", "status-active");
    usersListPage.actionButtonFor(username).should("be.visible").and("contain.text", buttonText);
  },
);

Then(
  "after reloading the Users Management page, user {string} should remain active with a green {string} badge and a {string} button",
  (username: string, badgeText: string, buttonText: string) => {
    usersListPage.reload();
    usersListPage
      .statusBadgeFor(username)
      .should("be.visible")
      .and("have.text", badgeText)
      .and("have.class", "status-active");
    usersListPage.actionButtonFor(username).should("be.visible").and("contain.text", buttonText);
    adminToken().then((token) =>
      findUserByUsername(token, username).then((user) => {
        assert.strictEqual(user.status, "ACTIVE", `server status of "${username}" after canceling deactivation`);
      }),
    );
  },
);

Then("the Client Login alert should display {string}", (expectedMessage: string) => {
  clientLoginPage.alert().should("be.visible").and("contain.text", expectedMessage);
});
