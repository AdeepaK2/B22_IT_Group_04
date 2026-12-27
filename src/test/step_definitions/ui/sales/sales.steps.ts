// Area: SAL – Sales Management (owner: Nethmal, 224065F).
// Step definitions for features/ui/sales/sales.feature (TC_UI_SALES_001 – 015).
// Actions go through the page objects (ui/…); every assertion lives here. Checks on the page use
// .should(callback), so Cypress retries them until the page has finished loading – no fixed waits.

import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { ApiBody } from "@api/common/apiClient";
import { Sale, salesApi } from "@api/sales/salesApi";
import { adminToken } from "@support/common/auth";
import { plantIdOf } from "@support/plant/plantData";
import { ADMIN_CUSTOMER, recordedSalesCount, saleOf, salePayload, salesOf } from "@support/sales/salesData";
import { adminLoginPage } from "@ui/admin/AdminLoginPage";
import { confirmDialog } from "@ui/common/ConfirmDialog";
import { plantFormPage } from "@ui/plant/PlantFormPage";
import { plantListPage } from "@ui/plant/PlantListPage";
import { SalesRow, salesListPage } from "@ui/sales/SalesListPage";
import { sellPlantPage } from "@ui/sales/SellPlantPage";

const SELL_REQUEST_ALIAS = "sellRequest";
const OTHER_TAB_SALE_ALIAS = "otherTabSale";
const PLANT_ORDER_ALIAS = "salesPlantOrder";
const LIST_QUERY_ALIAS = "salesListQuery";

/** Set by "a slow network holds back the sale request …" (TC_UI_SALES_009). */
let settleHeldSale: ((action: "send" | "cancel") => void) | undefined;

// A failed pending-state assertion skips the release step. Cancel before fixture cleanup can race the POST.
afterEach(() => {
  settleHeldSale?.("cancel");
});

/** Feature-table column -> field read from the Sales table. */
const COLUMNS: Record<string, keyof SalesRow> = {
  sale: "id",
  plant: "plant",
  quantity: "quantity",
  "total price": "totalPrice",
  "sold date": "soldDate",
  customer: "customer",
  "admin badge": "adminBadge",
};

type Projected = Record<string, string | number | boolean | string[]>;

// ---- helpers (assertions stay in this step layer) -------------------------------------------

const normalize = (value: string): string => value.replace(/\s+/g, " ").trim();
const listOf = (cell: string): string[] => cell.split(",").map((item) => item.trim());

function project(row: SalesRow, columns: string[]): Projected {
  const projected: Projected = {};
  columns.forEach((column) => {
    const field = COLUMNS[column];
    if (!field) {
      throw new Error(`Unknown Sales table column "${column}" (use: ${Object.keys(COLUMNS).join(", ")})`);
    }
    projected[column] = row[field];
  });
  return projected;
}

function expectedRow(row: Record<string, string>, columns: string[], saleId: number | undefined): Projected {
  const projected: Projected = {};
  columns.forEach((column) => {
    if (column === "sale") {
      projected[column] = saleId as number;
    } else if (column === "admin badge") {
      projected[column] = row[column] === "yes";
    } else {
      projected[column] = row[column];
    }
  });
  return projected;
}

/** Waits until the Sales table shows exactly these sales (by ID), in this order. */
function assertListedSales(refs: string[]): void {
  salesOf(refs).then((records) => {
    salesListPage.rows().should(($rows) => {
      const ids = salesListPage.readRows($rows).map((row) => row.id);
      assert.deepEqual(ids, records.map((record) => record.id), `sale IDs in the Sales table (expected ${refs.join(", ")})`);
    });
  });
}

function rowsFor(plant: string, $rows: JQuery<HTMLElement>): SalesRow[] {
  return salesListPage.readRows($rows).filter((row) => row.plant === plant);
}

// ---- Given / When: the Sales list -----------------------------------------------------------------

Given("the admin opens the Sales page", () => {
  salesListPage.visit();
});

When("the admin reloads the Sales page", () => {
  salesListPage.reload();
});

When("the admin clicks {string} in the Sales pagination", (label: string) => {
  salesListPage.goToPage(label);
});

When("the admin searches Sales for {string} with the Search button", (query: string) => {
  salesListPage.searchWithButton(query);
});

When("the admin opens a Sales bookmark with the query {string}", (query: string) => {
  salesListPage.visit(query);
});

When("the admin resets the Sales filters", () => {
  salesListPage.clickReset();
});

When("the admin selects the customer type {string} without clicking Search", (label: string) => {
  salesListPage.selectCustomerType(label);
});

When("the admin filters Sales sold from {string} to {string}", (soldFrom: string, soldTo: string) => {
  salesListPage.setSoldFrom(soldFrom);
  salesListPage.setSoldTo(soldTo);
  salesListPage.clickSearch();
});

When("the admin changes only Sold to to {string} and clicks Search", (soldTo: string) => {
  salesListPage.setSoldTo(soldTo);
  salesListPage.clickSearch();
});

When("the admin clicks the {string} column header", (label: string) => {
  salesListPage.clickHeader(label);
});

When("the admin clicks the {string} and {string} column headers", (first: string, second: string) => {
  salesListPage.rows().then(($rows) => {
    cy.wrap(salesListPage.readRows($rows).map((row) => row.plant), { log: false }).as(PLANT_ORDER_ALIAS);
  });
  cy.location("search").then((search) => cy.wrap(search, { log: false }).as(LIST_QUERY_ALIAS));
  salesListPage.clickHeader(first);
  salesListPage.clickHeader(second);
});

When("the admin views the Sales page at a width of {int} pixels", (width: number) => {
  cy.viewport(width, Cypress.config("viewportHeight"));
});

When("the admin clicks Delete on sale {string}", (ref: string) => {
  saleOf(ref).then((record) => {
    confirmDialog.openWith(() => salesListPage.deleteButton(record.id).click());
  });
});

When("the admin cancels the confirmation", () => {
  confirmDialog.cancel();
});

When("the admin confirms the deletion", () => {
  confirmDialog.confirm();
});

// ---- Then: the Sales list -----------------------------------------------------------------------

Then(
  "the Sales filters should show their defaults: customer type {string}, an empty search and empty sold dates",
  (customerType: string) => {
    salesListPage.customerType().find("option:selected").should("have.text", customerType);
    salesListPage.search().should("have.value", "");
    salesListPage.soldFrom().should("have.value", "");
    salesListPage.soldTo().should("have.value", "");
  },
);

Then("the Sales table headers should be:", (table: DataTable) => {
  const expected = table.raw()[0];
  salesListPage.headers().should(($headers) => {
    const labels = $headers.toArray().map((th) => normalize(th.textContent ?? ""));
    assert.deepEqual(labels, expected, "Sales table headers");
  });
});

Then("every Sales row should have a {string} button", (label: string) => {
  salesListPage.rows().should(($rows) => {
    const rows = salesListPage.readRows($rows);
    assert.isNotEmpty(rows, "Sales table rows");
    rows.forEach((row) => assert.deepEqual(row.actions, [label], `actions of the "${row.plant}" row`));
  });
});

Then("the Sales table should show, in order:", (table: DataTable) => {
  const rows = table.hashes();
  const columns = table.raw()[0];
  const refs = columns.includes("sale") ? rows.map((row) => row.sale) : [];
  salesOf(refs).then((records) => {
    const expected = rows.map((row, index) => expectedRow(row, columns, records[index]?.id));
    salesListPage.rows().should(($rows) => {
      const actual = salesListPage.readRows($rows).map((row) => project(row, columns));
      assert.deepEqual(actual, expected, "Sales table rows, in order");
    });
  });
});

Then("the Sales table should show sales #{int} down to #{int}", (newest: number, oldest: number) => {
  const refs: string[] = [];
  for (let number = newest; number >= oldest; number--) {
    refs.push(`#${number}`);
  }
  assertListedSales(refs);
});

Then("the Sales table should show only sale {string}", (ref: string) => {
  assertListedSales([ref]);
});

Then("sale {string} should still be listed", (ref: string) => {
  saleOf(ref).then((record) => {
    salesListPage.rows().should(($rows) => {
      const ids = salesListPage.readRows($rows).map((row) => row.id);
      assert.include(ids, record.id, `sale IDs in the Sales table (sale "${ref}")`);
    });
  });
});

Then("the Sales table should show the message {string}", (message: string) => {
  salesListPage.emptyMessage().should("have.text", message);
});

Then("the Sales summary should read {string}", (summary: string) => {
  salesListPage.summary().should("have.text", summary);
});

Then("the Sales summary should be empty", () => {
  salesListPage.summary().should("have.text", "");
});

Then("the Sales pagination should show the buttons:", (table: DataTable) => {
  const expected = table.raw()[0];
  salesListPage.paginationButtons().should(($buttons) => {
    assert.deepEqual($buttons.toArray().map((button) => normalize(button.textContent ?? "")), expected, "pagination buttons");
  });
});

Then("the Sales pagination should be hidden", () => {
  salesListPage.pagination().should("be.empty");
});

Then("the Sales page address should include page {int}", (page: number) => {
  cy.location("search").should((search) => {
    assert.strictEqual(new URLSearchParams(search).get("page"), String(page), "page in the address");
  });
});

Then("the Sales list should be on page 1", () => {
  cy.location("search").should((search) => {
    const page = new URLSearchParams(search).get("page");
    assert.include([null, "1"], page, "page in the address (page 1 is the default and may be left out)");
  });
});

Then("the Sales search box should be empty and show the placeholder {string}", (placeholder: string) => {
  salesListPage.search().should("have.value", "").and("have.attr", "placeholder", placeholder);
});

Then("the Sales search box should be empty", () => {
  salesListPage.search().should("have.value", "");
});

Then("the Customer type filter should offer:", (table: DataTable) => {
  const expected = table.raw()[0];
  salesListPage.customerType().should(($select) => {
    const options = $select.find("option").toArray().map((option) => normalize(option.textContent ?? ""));
    assert.deepEqual(options, expected, "Customer type options");
  });
});

Then("the Sold from field should be empty", () => {
  salesListPage.soldFrom().should("have.value", "");
});

Then("the Sales list should finish loading without an error message", () => {
  // Wait for the list request to answer first, so "no message" is not checked too early.
  salesListPage.tableBody().should(($body) => {
    assert.notInclude(normalize($body.text()), "Loading…", "Sales table body");
  });
  salesListPage.alertArea().should(($area) => {
    assert.equal(normalize($area.find(".alert-text").text()), "", "message shown above the Sales list");
  });
});

Then("the Sold to field should show no error", () => {
  salesListPage.soldToError().should("have.text", "");
  salesListPage.soldTo().should("not.have.class", "is-invalid");
});

Then("the Sold to field should show the error {string}", (message: string) => {
  salesListPage.soldToError().should("have.text", message).and("be.visible");
  salesListPage.soldTo().should("have.class", "is-invalid");
});

Then(
  "the Sales table should be sorted by {string} {word}, with plants {string}",
  (label: string, direction: string, plants: string) => {
    assert.include(["ascending", "descending"], direction, "sort direction in the feature file");
    salesListPage.header(label).should("have.attr", "aria-sort", direction);
    salesListPage.sortArrow(label).should("have.class", direction === "ascending" ? "bi-arrow-up" : "bi-arrow-down");
    salesListPage.rows().should(($rows) => {
      const order = salesListPage.readRows($rows).map((row) => row.plant);
      assert.deepEqual(order, listOf(plants), `plants sorted by ${label} (${direction})`);
    });
  },
);

Then("the {string} column header should have no sort control or arrow", (label: string) => {
  salesListPage.header(label).should("not.have.attr", "aria-sort");
  salesListPage.sortControls(label).should("not.exist");
});

Then("the Sales table order should not have changed", () => {
  cy.get<string>(`@${LIST_QUERY_ALIAS}`).then((before) => {
    cy.location("search").should("eq", before);
  });
  cy.get<string[]>(`@${PLANT_ORDER_ALIAS}`).then((before) => {
    salesListPage.rows().should(($rows) => {
      assert.deepEqual(salesListPage.readRows($rows).map((row) => row.plant), before, "plant order");
    });
  });
});

Then("every Sales table header should stay on one line", () => {
  salesListPage.headers().should(($headers) => {
    salesListPage.readHeaderLayout($headers).forEach((header) => {
      assert.isBelow(
        header.contentHeight,
        header.lineHeight * 1.5,
        `height of the "${header.label}" header (one line is ${header.lineHeight}px)`,
      );
    });
  });
});

Then("scrolling the Sales table horizontally should reveal the {string} column", (label: string) => {
  salesListPage.tableScroller().then(($box) => {
    const box = $box[0];
    assert.isAbove(box.scrollWidth, box.clientWidth, "table width compared with its visible width");
    salesListPage.header(label).then(($header) => {
      assert.isFalse(salesListPage.isHorizontallyInside($header[0], box), `"${label}" fully visible before scrolling`);
    });
  });
  salesListPage.scrollTableToEnd();
  salesListPage.tableScroller().then(($box) => {
    salesListPage.header(label).should(($header) => {
      assert.isTrue(salesListPage.isHorizontallyInside($header[0], $box[0]), `"${label}" fully visible after scrolling`);
    });
  });
});

Then("the Sales page should show the message {string}", (message: string) => {
  salesListPage.alertMessage().should("have.text", message);
});

Then(
  "exactly one new {string} sale should be listed, showing quantity {string}, total {string} and the grey Admin badge",
  (plant: string, quantity: string, total: string) => {
    recordedSalesCount(plant).then((baseline) => {
      salesListPage.rows().should(($rows) => {
        const rows = rowsFor(plant, $rows);
        assert.lengthOf(rows, baseline + 1, `"${plant}" rows in the Sales table`);
        const newest = rows[0];
        assert.strictEqual(newest.quantity, quantity, "quantity of the new sale");
        assert.strictEqual(newest.totalPrice, total, "total price of the new sale");
        assert.strictEqual(newest.customer, ADMIN_CUSTOMER, "customer of the new sale");
        assert.isTrue(newest.adminBadge, "grey Admin badge on the new sale");
      });
    });
  },
);

Then("the Sales list should show the recorded number of {string} sales", (plant: string) => {
  recordedSalesCount(plant).then((baseline) => {
    salesListPage.rows().should(($rows) => {
      assert.lengthOf(rowsFor(plant, $rows), baseline, `"${plant}" rows in the Sales table`);
    });
  });
});

Then("no Sales data or actions should be shown", () => {
  salesListPage.salesTable().should("not.exist");
  salesListPage.sellPlantButton().should("not.exist");
});

// ---- the confirmation dialog -------------------------------------------------------------------

Then("the confirmation dialog should ask {string}", (message: string) => {
  confirmDialog.message().should("be.visible").and("have.text", message);
});

Then("the confirmation dialog should offer {string} and {string}", (cancelLabel: string, confirmLabel: string) => {
  confirmDialog.cancelButton().should(($button) => assert.strictEqual(normalize($button.text()), cancelLabel));
  confirmDialog.okButton().should(($button) => assert.strictEqual(normalize($button.text()), confirmLabel));
});

Then("the confirmation dialog should be closed", () => {
  confirmDialog.dialog().should("not.be.visible");
});

// ---- Sell Plant -----------------------------------------------------------------------------------

When("the admin clicks Sell Plant", () => {
  salesListPage.openSellPlant();
});

When("the admin opens the Sell Plant page", () => {
  sellPlantPage.visit();
});

When("the admin selects plant {string} and enters quantity {string}", (plant: string, quantity: string) => {
  sellPlantPage.selectPlant(plant);
  sellPlantPage.enterQuantity(quantity);
});

When("the admin clicks Sell", () => {
  sellPlantPage.clickSell();
});

When("the admin clicks Cancel", () => {
  sellPlantPage.clickCancel();
});

When("the admin clicks the Sales breadcrumb", () => {
  sellPlantPage.clickSalesBreadcrumb();
});

/**
 * Stands in for browser network throttling: the sale request is held until the step below releases it,
 * so the pending state can be checked without any fixed wait.
 */
Given("a slow network holds back the sale request until it is released", () => {
  cy.intercept({ method: "POST", url: salesApi.basePath, times: 1 }, (request) => {
    return new Promise<void>((resolve) => {
      settleHeldSale = (action) => {
        try {
          if (action === "cancel") request.destroy();
          else request.continue();
        } finally {
          settleHeldSale = undefined;
          resolve();
        }
      };
    });
  }).as(SELL_REQUEST_ALIAS);
});

When("the held sale request is released", () => {
  cy.then(() => {
    if (!settleHeldSale) throw new Error("No sale request is being held");
    settleHeldSale("send");
  });
  cy.wait(`@${SELL_REQUEST_ALIAS}`);
});

/** Stands in for the second browser tab of TC_UI_SALES_012: the same Admin sale, sent through the API. */
When("the admin sells {int} {string} in another browser tab", (quantity: number, plant: string) => {
  adminToken().then((token) => {
    plantIdOf(plant)
      .then((plantId) => salePayload(plantId, quantity))
      .then((body) => salesApi.create(token, body).as(OTHER_TAB_SALE_ALIAS));
  });
});

Then("the sale in the other tab should be completed", () => {
  cy.get<Cypress.Response<ApiBody<Sale>>>(`@${OTHER_TAB_SALE_ALIAS}`).then((response) => {
    assert.strictEqual(response.status, 201, "HTTP status of the sale in the other tab");
    assert.strictEqual(response.body.success, true, "'success' flag of the sale in the other tab");
  });
});

Then("the sale from the other tab should be the only new {string} sale in the Sales list", (plant: string) => {
  salesListPage.visit();
  cy.get<Cypress.Response<ApiBody<Sale>>>(`@${OTHER_TAB_SALE_ALIAS}`).then((response) => {
    recordedSalesCount(plant).then((baseline) => {
      salesListPage.rows().should(($rows) => {
        const rows = rowsFor(plant, $rows);
        assert.lengthOf(rows, baseline + 1, `"${plant}" rows in the Sales table`);
        assert.include(rows.map((row) => row.id), response.body.data?.id, "the other tab's sale in the Sales table");
      });
    });
  });
});

Then("a {string} breadcrumb link should be visible", (label: string) => {
  sellPlantPage.breadcrumbSales().should("be.visible").and("have.text", label);
});

Then("the Plant dropdown should show {string}", (label: string) => {
  sellPlantPage.selectedPlant().should("have.text", label);
});

Then("the Quantity field should be an empty plain text field", () => {
  sellPlantPage.quantity().should("have.attr", "type", "text").and("have.value", "");
});

Then("the Plant dropdown should offer, in order:", (table: DataTable) => {
  const expected = table.raw().map((row) => row[0]);
  sellPlantPage.plantOptions().should(($options) => {
    assert.deepEqual($options.toArray().map((option) => normalize(option.textContent ?? "")), expected, "Plant options");
  });
});

Then("plant {string} should not be offered in the Plant dropdown", (plant: string) => {
  // The form is shown only after the in-stock plants have loaded.
  sellPlantPage.plantDropdown().should("be.visible");
  sellPlantPage.plantDropdown().should(($select) => {
    const options = $select.find("option").toArray().map((option) => normalize(option.textContent ?? ""));
    assert.isFalse(
      options.some((option) => option.startsWith(`${plant} (Stock:`)),
      `"${plant}" among the Plant options ${JSON.stringify(options)}`,
    );
  });
});

Then("the Plant dropdown should offer no plants", () => {
  sellPlantPage.plantDropdown().should("be.visible");
  sellPlantPage.plantOptions().should("not.exist");
});

Then("the Sell Plant page should show the hint {string}", (hint: string) => {
  sellPlantPage.plantHintText().should(($hint) => assert.strictEqual(normalize($hint.text()), hint, "Plant hint"));
});

Then("the sale summary should read {string}", (summary: string) => {
  sellPlantPage.summary().should(($summary) => {
    assert.isTrue($summary.is(":visible"), "sale summary is visible");
    assert.strictEqual(normalize($summary.text()), summary, "sale summary");
  });
});

Then("the Sell button should be disabled while the sale request is pending", () => {
  cy.wrap(null, { log: false }).should(() => assert.isFunction(settleHeldSale, "the sale request has been sent"));
  sellPlantPage.sell().should("be.disabled");
});

Then("the Quantity field should show the error {string}", (message: string) => {
  sellPlantPage.quantityError().should("have.text", message).and("be.visible");
  sellPlantPage.quantity().should("have.class", "is-invalid");
});

// ---- Admin Plants page (stock checks and changes named in the test cases) -------------------------

When(
  "the admin sets the stock of plant {string} to {string} on the Admin Plants page",
  (plant: string, quantity: string) => {
    plantListPage.visit(plant);
    plantListPage.edit(plant);
    plantFormPage.setQuantity(quantity);
    plantFormPage.save();
    cy.location("pathname").should("eq", plantListPage.path);
  },
);

Then("the Admin Plants page should show stock {string} for plant {string}", (stock: string, plant: string) => {
  plantListPage.visit(plant);
  plantListPage.stock(plant).should("have.text", stock);
});

// ---- Admin Login (TC_UI_SALES_015) ---------------------------------------------------------------

Then("the Admin Login page should show the heading {string}", (heading: string) => {
  adminLoginPage.heading().should("have.text", heading);
});
