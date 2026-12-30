// Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
// Step definitions for features/ui/catalog/catalog.feature (TC_UI_PLANT_001 – 015).
// Actions go through the page objects; every assertion lives here. Expected values come from the feature
// file. List checks use .should(callback), so Cypress retries them until the page has finished loading.

import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { purchaseApi } from "@api/catalog/purchaseApi";
import { loginAsClient, startClientUiSession } from "@support/common/auth";
import { plantIdOf } from "@support/plant/plantData";
import { buyPlantPage } from "@ui/catalog/BuyPlantPage";
import { catalogPage } from "@ui/catalog/CatalogPage";
import { plantDetailsPage } from "@ui/catalog/PlantDetailsPage";
import { purchasesPage } from "@ui/catalog/PurchasesPage";
import { clientHeader } from "@ui/client-auth/ClientHeader";
import { clientLoginPage } from "@ui/client-auth/ClientLoginPage";

// ---- helpers (assertions stay in this step layer) -------------------------------------------

/** The page the Client Login page sends the user to after login (its returnTo parameter). */
function assertReturnAddress(expectedPath: string): void {
  cy.location("pathname").should("eq", clientLoginPage.path);
  cy.location("search").should((search) => {
    assert.strictEqual(new URLSearchParams(search).get("returnTo"), expectedPath, "return address after login");
  });
}

/** An instant as the Client App shows it: Sri Lanka time, e.g. "26 Nov 2026, 13:42" (SRS 2.5). */
function inSriLankaTime(instant: string): string {
  return new Date(instant).toLocaleString("en-GB", {
    timeZone: "Asia/Colombo",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}

// ---- Given -----------------------------------------------------------------------------------

Given("the client is logged in to the Client App", () => {
  loginAsClient().then((login) => startClientUiSession(login));
});

// ---- When: catalog and details ---------------------------------------------------------------

When("a/the guest/client opens the Plant Catalog", () => {
  catalogPage.visit();
});

When("the guest/client searches the catalog for {string} with Enter", (text: string) => {
  catalogPage.searchWithEnter(text);
});

When("the guest/client searches the catalog for {string} with the Search button", (text: string) => {
  catalogPage.searchWithButton(text);
});

When("the guest/client filters the catalog by {string}", (option: string) => {
  catalogPage.selectCategory(option);
});

When("the guest/client sorts the catalog by {string}", (option: string) => {
  catalogPage.selectSort(option);
});

When("the guest/client resets the catalog filters", () => {
  catalogPage.reset();
});

When("the guest/client refreshes the catalog", () => {
  catalogPage.reload();
});

When("the guest/client moves to catalog page {int}", (page: number) => {
  catalogPage.goToPage(page);
});

When("the guest/client opens Plant Details for {string}", (plant: string) => {
  catalogPage.openDetails(plant);
});

When("the guest/client returns to the catalog", () => {
  plantDetailsPage.backToCatalog();
});

When("the guest/client clicks Buy for {string}", (plant: string) => {
  catalogPage.buy(plant);
});

// ---- When: buying ----------------------------------------------------------------------------

When("the client opens the Buy Plant page for {string}", (plant: string) => {
  plantIdOf(plant).then((id) => buyPlantPage.visit(id));
});

When("the client enters purchase quantity {string}", (quantity: string) => {
  buyPlantPage.enterQuantity(quantity);
});

When("the client submits purchase quantity {string}", (quantity: string) => {
  buyPlantPage.enterQuantity(quantity);
  buyPlantPage.confirm();
});

When("the client double-clicks Confirm Purchase for quantity {string}", (quantity: string) => {
  buyPlantPage.enterQuantity(quantity);
  buyPlantPage.doubleClickConfirm();
});

When("a guest opens My Purchases", () => {
  purchasesPage.visit();
});

When("the client logs in through the login form", () => {
  const username: string = Cypress.expose("clientUser");
  cy.env(["clientPass"]).then(({ clientPass }) => clientLoginPage.submitLogin(username, clientPass));
});

// ---- Then: header ----------------------------------------------------------------------------

Then("the Client header should show a guest on the Plants page", () => {
  clientHeader.plantsLink().should("be.visible").and("have.class", "active");
  clientHeader.loginLink().should("be.visible");
  clientHeader.registerLink().should("be.visible");
  clientHeader.username().should("not.exist");
  clientHeader.myPurchasesLink().should("not.exist");
});

Then("the Client header should show the logged-in client on the My Purchases page", () => {
  clientHeader.username().should("have.text", Cypress.expose("clientUser"));
  clientHeader.myPurchasesLink().should("be.visible").and("have.class", "active");
  clientHeader.logoutButton().should("be.visible");
});

// ---- Then: catalog ---------------------------------------------------------------------------

/** | name | or | name | price | – exactly these cards, in this order. */
Then("the catalog should show these plants, in order:", (table: DataTable) => {
  const expected = table.hashes();
  const columns = Object.keys(expected[0]);
  catalogPage.allCards().should(($cards) => {
    const actual = catalogPage.readCards($cards).map((card) => Cypress._.pick(card, columns));
    assert.deepEqual(actual, expected, "plant cards in page order");
  });
});

Then("the catalog page should show {int} plants and the summary {string}", (count: number, summary: string) => {
  catalogPage.allCards().should("have.length", count);
  catalogPage.summary().should("have.text", summary);
});

Then(
  "plant card {string} should show category {string}, price {string} and badge {string}",
  (plant: string, category: string, price: string, badge: string) => {
    catalogPage.category(plant).should("be.visible").and("have.text", category);
    catalogPage.price(plant).should("be.visible").and("have.text", price);
    catalogPage.badge(plant).should("be.visible").and("have.text", badge);
  },
);

Then("plant card {string} should show {string} and an enabled Buy button", (plant: string, badge: string) => {
  catalogPage.badge(plant).should("have.text", badge);
  catalogPage.buyButton(plant).should("be.visible").and("be.enabled");
});

Then("plant card {string} should show {string} and a disabled Buy button", (plant: string, badge: string) => {
  catalogPage.badge(plant).should("have.text", badge);
  catalogPage.buyButton(plant).should("be.visible").and("be.disabled");
});

Then("the catalog address should contain {string}", (query: string) => {
  cy.location("search").should("contain", query);
});

Then("the catalog Category filter should start with {string}", (option: string) => {
  catalogPage.categoryOptions().first().should("have.text", option);
});

Then("the catalog Category filter should list under {string}:", (group: string, table: DataTable) => {
  const expected = table.hashes().map((row) => row.option);
  catalogPage.categoryGroupOptions(group).should(($options) => {
    assert.deepEqual([...$options].map((option) => option.textContent), expected, `options under "${group}"`);
  });
});

Then(
  "the catalog filters should show search {string}, category {string} and sort {string}",
  (search: string, category: string, sort: string) => {
    catalogPage.searchField().should("have.value", search);
    catalogPage.selectedCategory().should("have.text", category);
    catalogPage.selectedSort().should("have.text", sort);
  },
);

// ---- Then: Plant Details ---------------------------------------------------------------------

Then("Plant Details should show {string} in {string} at {string}", (name: string, category: string, price: string) => {
  plantDetailsPage.name().should("have.text", name);
  plantDetailsPage.category().should("have.text", category);
  plantDetailsPage.price().should("have.text", price);
});

Then("Plant Details should show {string} and a disabled Buy button", (badge: string) => {
  plantDetailsPage.badge().should("have.text", badge);
  plantDetailsPage.buyButton().should("be.visible").and("be.disabled");
});

// ---- Then: Buy Plant -------------------------------------------------------------------------

Then("the Client Login page should return to the Buy Plant page of {string} after login", (plant: string) => {
  plantIdOf(plant).then((id) => assertReturnAddress(buyPlantPage.path(id)));
});

Then("the Client Login page should return to {string} after login", (path: string) => {
  assertReturnAddress(path);
});

Then(
  "the Buy Plant page should show {string}, price {string} and stock {string}",
  (name: string, price: string, stock: string) => {
    buyPlantPage.name().should("have.text", name);
    buyPlantPage.unitPrice().should("have.text", price);
    buyPlantPage.availableStock().should("have.text", stock);
  },
);

Then("the Buy Plant page should show {string} and a disabled Confirm Purchase button", (message: string) => {
  buyPlantPage.outOfStockMessage().should("be.visible").and("contain.text", message);
  buyPlantPage.confirmButton().should("be.disabled");
});

Then("the purchase quantity should be {string}", (quantity: string) => {
  buyPlantPage.quantity().should("have.value", quantity);
});

Then("Total Price should show {string}", (total: string) => {
  buyPlantPage.totalPrice().should("have.text", total);
});

Then("the quantity error should read {string}", (message: string) => {
  buyPlantPage.quantityError().should("be.visible").and("have.text", message);
});

Then("available stock should show {string}", (stock: string) => {
  buyPlantPage.availableStock().should("have.text", stock);
});

// ---- Then: My Purchases ----------------------------------------------------------------------

Then("the My Purchases message should be {string}", (message: string) => {
  purchasesPage.alertMessage().should("be.visible").and("have.text", message);
});

Then("the My Purchases table should be displayed", () => {
  purchasesPage.table().should("be.visible");
});

/** | plant | quantity | unit price | total | – exactly these purchases, newest first. */
Then("My Purchases should list:", (table: DataTable) => {
  const expected = table.hashes().map((row) => ({
    plant: row.plant,
    quantity: row.quantity,
    unitPrice: row["unit price"],
    total: row.total,
  }));
  purchasesPage.rows().should(($rows) => {
    assert.deepEqual(purchasesPage.readRows($rows), expected, "purchases in page order");
  });
});

Then("the latest purchase date should be shown in Sri Lanka time", () => {
  loginAsClient()
    .then(({ token }) => purchaseApi.list(token))
    .then((response) => {
      assert.strictEqual(response.status, 200, "HTTP status of GET /api/client/purchases");
      assert.isNotEmpty(response.body.data?.content, "the Client's purchases");
      const [latest] = response.body.data!.content;
      purchasesPage.dates().first().should("have.text", inSriLankaTime(latest.purchaseDate));
    });
});
