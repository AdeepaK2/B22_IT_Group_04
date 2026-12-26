// Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
// UI assertions live here; page objects expose actions and elements only.

import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { getPurchases } from "@api/catalog/catalogApi";
import { categoryIdOf } from "@support/category/categoryData";
import { loginAsClient, startClientUiSession } from "@support/common/auth";
import { plantIdOf } from "@support/plant/plantData";
import { buyPlantPage } from "@ui/catalog/BuyPlantPage";
import { catalogPage } from "@ui/catalog/CatalogPage";
import { plantDetailsPage } from "@ui/catalog/PlantDetailsPage";
import { purchasesPage } from "@ui/catalog/PurchasesPage";

function expectNames(names: string[]): void {
  catalogPage.names().should(($names) => {
    expect([...$names].map((item) => item.textContent?.trim())).to.deep.equal(names);
  });
}

function sortValue(label: string): string {
  const values: Record<string, string> = {
    "Name (A to Z)": "name-asc",
    "Name (Z to A)": "name-desc",
    "Price (low to high)": "price-asc",
    "Price (high to low)": "price-desc",
  };
  const value = values[label];
  if (!value) throw new Error(`Unknown catalog sort option: ${label}`);
  return value;
}

Given("the client is logged into the Client App", () => {
  loginAsClient().then((login) => {
    startClientUiSession(login);
    cy.visit("/client/plants");
  });
});

Given("the client has no purchases", () => {
  // @catalog cleanup empties the test database before each scenario.
  cy.wrap(null, { log: false });
});

When("a guest opens the Plant Catalog", () => catalogPage.visit());
When("the client opens the Plant Catalog", () => catalogPage.visit());
When("a guest searches the catalog for {string} with Enter", (term: string) => {
  cy.location("pathname").then((path) => {
    if (path !== "/client/plants") catalogPage.visit();
    catalogPage.search(term, true);
  });
});
When("a guest searches the catalog for {string} with the Search button", (term: string) => {
  cy.location("pathname").then((path) => {
    if (path !== "/client/plants") catalogPage.visit();
    catalogPage.search(term);
  });
});
When("the guest searches the catalog for {string} with the Search button", (term: string) => {
  cy.location("pathname").then((path) => {
    if (path !== "/client/plants") catalogPage.visit();
    catalogPage.search(term);
  });
});
When("the guest refreshes the catalog", () => cy.reload());
When("the guest filters the catalog by {string}", (name: string) => {
  const categoryName = name.startsWith("All ") ? name.slice(4) : name;
  categoryIdOf(categoryName).then((id) => catalogPage.selectCategory(String(id)));
});
When("the guest sorts by {string}", (label: string) => catalogPage.selectSort(sortValue(label)));
When("the guest resets the catalog filters", () => catalogPage.reset());
When("the guest opens Plant Details for {string}", (name: string) => {
  catalogPage.card(name).find("a.plant-name").click();
});
When("the guest returns to the catalog", () => plantDetailsPage.backToCatalog());
When("the guest clicks Buy for {string}", (name: string) => {
  catalogPage.card(name).find("button.btn-buy").click();
});
When("the client opens Plant Details for {string}", (name: string) => {
  catalogPage.card(name).find("a.plant-name").click();
});
When("the client opens the Buy Plant page for {string}", (name: string) => {
  plantIdOf(name).then((id) => buyPlantPage.visit(id));
});
When("the client opens the Buy Plant page for {string} directly", (name: string) => {
  plantIdOf(name).then((id) => buyPlantPage.visit(id));
});
When("the client enters purchase quantity {string}", (quantity: string) => buyPlantPage.setQuantity(quantity));
When("the client submits quantity {string}", (quantity: string) => {
  buyPlantPage.setQuantity(quantity);
  buyPlantPage.confirmPurchase();
});
When("the client submits an empty quantity", () => {
  buyPlantPage.clearQuantity();
  buyPlantPage.confirmPurchase();
});
When("the client purchases quantity {string}", (quantity: string) => {
  buyPlantPage.setQuantity(quantity);
  buyPlantPage.doubleConfirmPurchase();
});
When("a guest opens My Purchases", () => purchasesPage.visit());
When("the client logs in through the login form", () => {
  const username: string = Cypress.expose("clientUser");
  cy.env(["clientPass"]).then(({ clientPass }) => {
    cy.get('[data-testid="login-username"]').type(username);
    cy.get('[data-testid="login-password"]').type(clientPass);
    cy.get('[data-testid="login-submit"]').click();
  });
});
When("the client clicks Browse plants", () => purchasesPage.browsePlants());
When("the guest moves to catalog page {int}", (page: number) => catalogPage.goToPage(page));

Then("the catalog page should show the Guest header", () => {
  cy.get('[data-testid="header-plants"]').should("have.class", "active");
  cy.get('[data-testid="header-login"]').should("be.visible");
  cy.get('[data-testid="header-register"]').should("be.visible");
  cy.get('[data-testid="header-username"]').should("not.exist");
  cy.get('[data-testid="header-my-purchases"]').should("not.exist");
});
Then("the catalog should show plant card {string} with category {string} and price {string}",
  (name: string, path: string, price: string) => {
    catalogPage.card(name).should("be.visible").within(() => {
      cy.get(".plant-category").should("have.text", path);
      cy.get(".plant-price").should("have.text", price);
      cy.get(".stock-badge").should("be.visible");
      cy.get(".btn-buy").should("be.visible");
    });
  });
Then("the catalog summary should show the result range", () => {
  catalogPage.summaryText().should(($summary) => {
    expect($summary.text().trim()).to.match(/^Showing 1 of 1 plants?$/);
  });
});
Then("the catalog should show only plant card {string}", (name: string) => {
  expectNames([name]);
});
Then("the catalog address and search field should retain {string}", (term: string) => {
  cy.location("search").should("contain", `search=${encodeURIComponent(term)}`);
  catalogPage.searchValue().should("have.value", term);
});
Then("the Category dropdown should contain grouped Indoor options", () => {
  catalogPage.categoryValue().find('option[value=""]').should("have.text", "All categories");
  catalogPage.categoryValue().find('optgroup[label="Indoor"] option').then(($options) => {
    expect([...$options].map((option) => option.textContent?.trim())).to.deep.equal(["All Indoor", "Foliage", "Succulents"]);
  });
});
Then("the catalog should include plants {string} and {string}", (first: string, second: string) => {
  catalogPage.names().then(($names) => {
    const names = [...$names].map((item) => item.textContent?.trim());
    expect(names).to.include.members([first, second]);
  });
});
Then("catalog category {string} should be selected", (path: string) => {
  const category = path.split(" > ").pop()!;
  categoryIdOf(category).then((id) => catalogPage.categoryValue().should("have.value", String(id)));
});
Then("catalog search, category and sort should show their default values", () => {
  catalogPage.searchValue().should("have.value", "");
  catalogPage.categoryValue().should("have.value", "");
  catalogPage.sortValue().should("have.value", "name-asc");
});
Then("all catalog plants should be shown", () => catalogPage.cardsList().should("have.length", 2));
Then("the catalog prices should be formatted with two decimals", () => {
  catalogPage.cardsList().then(($cards) => {
    const prices = [...$cards].map((card) => card.querySelector(".plant-price")?.textContent?.trim() ?? "");
    expect(prices).to.have.members(["1,250.00", "400.00", "100.00"]);
  });
});
Then("plant card {string} should show {string} and a disabled Buy button", (name: string, badge: string) => {
  catalogPage.card(name).find(".stock-badge").should("have.text", badge);
  catalogPage.card(name).find(".btn-buy").should("be.disabled");
});
Then("plant card {string} should show {string} and an enabled Buy button", (name: string, badge: string) => {
  catalogPage.card(name).find(".stock-badge").should("have.text", badge);
  catalogPage.card(name).find(".btn-buy").should("be.enabled");
});
Then("Plant Details should show {string} and a disabled Buy button", (badge: string) => {
  plantDetailsPage.badge().should("have.text", badge);
  cy.get('[data-testid="buy-button"]').should("be.disabled");
});
Then("the Buy Plant page should show the out-of-stock message and disabled Confirm Purchase", () => {
  cy.get('[data-testid="out-of-stock-message"]').should("contain.text", "This plant is out of stock");
  buyPlantPage.confirmButton().should("be.disabled");
});
Then("Plant Details should show {string} in {string} at {string}", (name: string, path: string, price: string) => {
  plantDetailsPage.name().should("have.text", name);
  plantDetailsPage.category().should("have.text", path);
  plantDetailsPage.price().should("have.text", price);
});
Then("the browser title should be {string}", (title: string) => cy.title().should("equal", title));
Then("the catalog should retain category {string} and sort {string}", (category: string, sort: string) => {
  categoryIdOf(category).then((id) => catalogPage.categoryValue().should("have.value", String(id)));
  catalogPage.sortValue().should("have.value", sortValue(sort));
});
Then("the client login page should have a return address for the Buy Plant page", () => {
  cy.location("pathname").should("eq", "/client/login");
  cy.location("search").should((search) => {
    expect(decodeURIComponent(search)).to.match(/returnTo=\/client\/plants\/\d+\/buy/);
  });
});
Then("the client login page should have a return address for My Purchases", () => {
  cy.location("pathname").should("eq", "/client/login");
  cy.location("search").should("contain", "returnTo=%2Fclient%2Fpurchases");
});
Then("the Buy Plant page should show {string}, price {string} and stock {string}", (name: string, price: string, stock: string) => {
  cy.get('[data-testid="buy-plant-name"]').should("have.text", name);
  cy.get('[data-testid="buy-unit-price"]').should("have.text", price);
  buyPlantPage.availableStock().should("have.text", stock);
});
Then("quantity should default to 1 and total price should be {string}", (total: string) => {
  buyPlantPage.quantityInput().should("have.value", "1");
  buyPlantPage.totalText().should("have.text", total);
});
Then("Total Price should show {string}", (total: string) => buyPlantPage.totalText().should("have.text", total));
Then("the quantity error should read {string}", (message: string) => buyPlantPage.errorText().should("have.text", message));
Then("available stock should remain {string}", (stock: string) => buyPlantPage.availableStock().should("have.text", stock));
Then("available stock should show {string}", (stock: string) => buyPlantPage.availableStock().should("have.text", stock));
Then("the Client should be on My Purchases with success message {string}", (message: string) => {
  cy.location("pathname").should("eq", "/client/purchases");
  cy.get('[data-testid="page-alert"]').should("contain.text", message);
});
Then("the latest purchase should show {string}, quantity {int}, unit price {string} and total {string}",
  (name: string, quantity: number, unit: string, total: string) => {
    purchasesPage.rowFor(name).within(() => {
      cy.get(".purchase-quantity").should("have.text", String(quantity));
      cy.get(".purchase-unit-price").should("have.text", unit);
      cy.get(".purchase-total").should("have.text", total);
    });
    purchasesPage.rows().should("have.length", 1);
  });
Then("the latest purchase date should be shown in Sri Lanka time", () => {
  loginAsClient().then((login) => getPurchases(login.token).then((response) => {
    if (response.status !== 200 || !response.body.data?.content.length) {
      throw new Error(`Could not read purchase timestamp: HTTP ${response.status}`);
    }
    const expected = new Date(response.body.data.content[0].purchaseDate).toLocaleString("en-GB", {
      timeZone: "Asia/Colombo", day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    });
    purchasesPage.rows().first().should("contain.text", expected);
  }));
});
Then("My Purchases page should be displayed", () => {
  cy.location("pathname").should("eq", "/client/purchases");
  cy.get('[data-testid="purchases-table"], [data-testid="purchases-empty"]').should("be.visible");
});
Then("the Client header should show the username and active My Purchases link", () => {
  cy.get('[data-testid="header-username"]').should("have.text", Cypress.expose("clientUser"));
  cy.get('[data-testid="header-my-purchases"]').should("have.class", "active");
  cy.get('[data-testid="header-logout"]').should("be.visible");
});
Then("the Plant Catalog should be open", () => cy.location("pathname").should("eq", "/client/plants"));
Then("the first catalog page should show {int} plants and summary {string}", (count: number, summary: string) => {
  catalogPage.cardsList().should("have.length", count);
  catalogPage.summaryText().should("have.text", summary);
  catalogPage.sortValue().should("have.value", "name-asc");
});
Then("the second catalog page should show {int} plants and summary {string}", (count: number, summary: string) => {
  catalogPage.cardsList().should("have.length", count);
  catalogPage.summaryText().should("have.text", summary);
});
Then("catalog page {int} should still be shown", (page: number) => {
  cy.location("search").should("contain", `page=${page}`);
  catalogPage.cardsList().should("have.length", 3);
});
