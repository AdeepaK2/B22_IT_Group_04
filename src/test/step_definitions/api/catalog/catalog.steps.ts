// Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
// Catalog API actions and assertions for features/api/catalog/catalog.feature.

import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { ApiBody, PageOf } from "@api/common/apiClient";
import { getBuyInformation, getCatalog, getCatalogPlant, getPurchases, makePurchase } from "@api/catalog/catalogApi";
import { categoryIdOf } from "@support/category/categoryData";
import { adminToken, clientToken } from "@support/common/auth";
import { lastResponse, RESPONSE_ALIAS } from "@support/common/aliases";
import { createPlant, plantIdOf } from "@support/plant/plantData";
import { createSecondaryClientPurchase } from "@support/catalog/catalogClientData";

type CatalogItem = {
  id: number; name: string; price: number; categoryId: number; categoryPath: string;
  stockStatus: string; stockLabel: string; availableQuantity?: number; canBuy: boolean;
};
type CatalogPage = PageOf<CatalogItem>;
type CatalogDetails = CatalogItem & { parentCategoryName: string; categoryName: string };
type BuyInfo = { plantId: number; plantName: string; unitPrice: number; availableStock: number; outOfStock: boolean };
type Purchase = { id: number; plantId: number; plantName: string; quantity: number; unitPrice: number; totalPrice: number; purchaseDate: string };

function remember<T>(request: Cypress.Chainable<Cypress.Response<ApiBody<T>>>): void {
  request.as(RESPONSE_ALIAS);
}

function plantBuyInfo(name: string): Cypress.Chainable<BuyInfo> {
  return clientToken().then((token) =>
    plantIdOf(name).then((id) => getBuyInformation(token, id).then((response) => {
      if (response.status !== 200 || !response.body.data) {
        throw new Error(`Precondition failed: buy information for "${name}" returned HTTP ${response.status}`);
      }
      return response.body.data;
    })),
  );
}

function purchase(name: string, quantity: number): Cypress.Chainable<Cypress.Response<ApiBody<Purchase>>> {
  return clientToken().then((token) => plantIdOf(name).then((id) => makePurchase(token, id, quantity)));
}

When("a guest requests the default catalog page", () => remember(getCatalog()));
When("a guest searches the catalog for {string}", (search: string) => remember(getCatalog({ search })));
When("a guest filters the catalog by the {string} category", (name: string) => {
  categoryIdOf(name).then((categoryId) => remember(getCatalog({ categoryId, size: 100 })));
});
When("a guest sorts the catalog by price descending", () => remember(getCatalog({ sortBy: "price", sortDir: "desc" })));
When("a guest requests catalog page zero", () => remember(getCatalog({ page: 0 })));
When("a guest retrieves all catalog plants", () => remember(getCatalog({ size: 100 })));
When("a guest retrieves catalog details for {string}", (name: string) => {
  plantIdOf(name).then((id) => remember(getCatalogPlant(id)));
});
When("a guest retrieves catalog details for plant ID {int}", (id: number) => remember(getCatalogPlant(id)));
When("the client retrieves buy information for {string}", (name: string) => {
  clientToken().then((token) => plantIdOf(name).then((id) => remember(getBuyInformation(token, id))));
});
When("a guest retrieves buy information for {string}", (name: string) => {
  plantIdOf(name).then((id) => remember(getBuyInformation(undefined, id)));
});
When("the client purchases {int} of {string}", (quantity: number, name: string) => {
  remember(purchase(name, quantity).then((response) => {
    if (response.status !== 201) {
      throw new Error(`Purchase failed: HTTP ${response.status} – ${response.body.message}`);
    }
    return response;
  }));
});
When("the client attempts to purchase {int} of {string}", (quantity: number, name: string) => {
  purchase(name, quantity).as(RESPONSE_ALIAS);
});
When("the client retrieves purchase history", () => {
  clientToken().then((token) => remember(getPurchases(token)));
});

Then("the page-zero response should identify the invalid page", () => {
  lastResponse<ApiBody<unknown>>().then(({ body }) => {
    expect(body.success).to.equal(false);
    expect(body.message.toLowerCase()).to.include("page");
  });
});

Given("a catalog plant {string} in category {string} costs {float} and has quantity {int}",
  (name: string, category: string, price: number, quantity: number) => {
    adminToken().then((token) => categoryIdOf(category).then((categoryId) =>
      createPlant(token, name, categoryId, { price, quantity }),
    ));
  });
Given("a second Client has purchased {string}", (plantName: string) => {
  createSecondaryClientPurchase(plantName, 1).then((id) => cy.wrap(id, { log: false }).as("secondClientPurchaseId"));
});
Then("the catalog response should have defaults page {int} and size {int}", (page: number, size: number) => {
  lastResponse<ApiBody<CatalogPage>>().then(({ body }) => {
    expect(body.success).to.equal(true);
    expect(body.data).to.include({ page, size });
  });
});
Then("the catalog plant names should be in ascending order", () => {
  lastResponse<ApiBody<CatalogPage>>().then(({ body }) => {
    const names = body.data!.content.map((plant) => plant.name);
    expect(names).to.deep.equal([...names].sort((a, b) => a.localeCompare(b)));
  });
});
Then("the catalog should contain only plants matching {string}", (term: string) => {
  lastResponse<ApiBody<CatalogPage>>().then(({ body }) => {
    expect(body.data!.content.map((plant) => plant.name)).to.deep.equal(["Aloe Vera"]);
    expect(body.data!.content.every((plant) => plant.name.toLowerCase().includes(term.toLowerCase()))).to.equal(true);
  });
});
Then("the catalog should contain plants in the {string} category tree only", (main: string) => {
  lastResponse<ApiBody<CatalogPage>>().then(({ body }) => {
    expect(body.data!.content.length).to.be.greaterThan(0);
    expect(body.data!.content.every((plant) => plant.categoryPath.startsWith(`${main} > `))).to.equal(true);
    expect(body.data!.content.map((plant) => plant.name)).to.include.members(["Aloe Vera", "Snake Plant"]);
    expect(body.data!.content.map((plant) => plant.name)).not.to.include("Fern");
  });
});
Then("the catalog prices should be in descending order", () => {
  lastResponse<ApiBody<CatalogPage>>().then(({ body }) => {
    const prices = body.data!.content.map((plant) => plant.price);
    expect(prices).to.deep.equal([...prices].sort((a, b) => b - a));
  });
});
Then("catalog stock display should follow the SRS rules", () => {
  lastResponse<ApiBody<CatalogPage>>().then(({ body }) => {
    const byName = new Map(body.data!.content.map((plant) => [plant.name, plant]));
    expect(byName.get("Peace Lily")).to.include({ stockStatus: "OUT_OF_STOCK", stockLabel: "Out of Stock", canBuy: false });
    expect(byName.get("Echeveria")).to.include({ stockStatus: "LOW_STOCK", stockLabel: "Only 4 left", canBuy: true, availableQuantity: 4 });
    expect(byName.get("Threshold Stock Plant")).to.include({ stockStatus: "IN_STOCK", stockLabel: "In Stock", canBuy: true });
    expect(byName.get("Single Stock Plant")).to.include({ stockStatus: "LOW_STOCK", stockLabel: "Only 1 left", canBuy: true, availableQuantity: 1 });
  });
});
Then("catalog details should describe {string} in {string} at price {float}", (name: string, path: string, price: number) => {
  lastResponse<ApiBody<CatalogDetails>>().then(({ body }) => {
    expect(body.success).to.equal(true);
    expect(body.data).to.include({ name, categoryPath: path, price });
  });
});
Then("buy information should be for {string} at {float} with stock {int}", (name: string, price: number, stock: number) => {
  lastResponse<ApiBody<BuyInfo>>().then(({ body }) => {
    expect(body.success).to.equal(true);
    expect(body.data).to.include({ plantName: name, unitPrice: price, availableStock: stock, outOfStock: false });
  });
});
Then("the purchase total should be {float}", (total: number) => {
  lastResponse<ApiBody<Purchase>>().then(({ body }) => {
    expect(body.success).to.equal(true);
    expect(body.data?.totalPrice).to.equal(total);
  });
});
Then("the buy information for {string} should show stock {int}", (name: string, stock: number) => {
  plantBuyInfo(name).then((info) => expect(info.availableStock).to.equal(stock));
});
Then("the response should contain the current stock validation message", () => {
  lastResponse<ApiBody<unknown>>().then(({ body }) => {
    expect(body.success).to.equal(false);
    expect(body.errors?.quantity).to.equal("Only 5 items available in stock");
  });
});
Then("purchase history should use default pagination, newest-first ordering and exclude the other Client's purchase", () => {
  lastResponse<ApiBody<PageOf<Purchase>>>().then(({ body }) => {
    expect(body.success).to.equal(true);
    expect(body.data).to.include({ page: 1, size: 10 });
    const purchases = body.data!.content;
    expect(purchases.map((purchase) => purchase.plantName)).to.have.members(["Snake Plant", "Aloe Vera"]);
    const times = purchases.map((purchase) => Date.parse(purchase.purchaseDate));
    expect(times[0]).to.be.at.least(times[1]);
    cy.get<number>("@secondClientPurchaseId").then((otherClientId) => {
      expect(purchases.map((purchase) => purchase.id)).not.to.include(otherClientId);
    });
  });
});
