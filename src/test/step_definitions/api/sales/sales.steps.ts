// Area: SAL – Sales Management (owner: Nethmal, 224065F).
// Step definitions for features/api/sales/sales.feature (TC_API_SALES_001 – 015).
// When steps call the API clients and alias the response; Then steps assert the exact values of the test cases.
// Lecturer rule: no built-in/chained assertions on the request – capture the response, then validate
// it separately with assert (Cypress equivalent of JUnit assertEquals).

import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { stockOf } from "../../common/test-data.steps";
import { purchaseApi } from "@api/catalog/purchaseApi";
import { ApiBody, MAX_PAGE_SIZE, mediaType, PageOf } from "@api/common/apiClient";
import { plantApi, PlantOption } from "@api/plant/plantApi";
import { CustomerType, Sale, SaleListQuery, salesApi } from "@api/sales/salesApi";
import { lastResponse, RESPONSE_ALIAS } from "@support/common/aliases";
import { adminToken, clientToken } from "@support/common/auth";
import { plantIdOf } from "@support/plant/plantData";
import {
  ADMIN_CUSTOMER,
  allPurchases,
  allSales,
  clientTokenFor,
  emptySalePayload,
  recordedNumber,
  recordedSalesCount,
  recordNumber,
  recordSalesCount,
  saleOf,
  salePayload,
  salesCount,
  salesOf,
  saleWithId,
  SaleRecord,
} from "@support/sales/salesData";
// Types only: salesTasks.ts runs in Node and must never be bundled into the browser.
import type { TogetherRequest, TogetherResponse } from "@support/sales/salesTasks";

const PAGES_ALIAS = "salesPages";
const RACE_ALIAS = "saleRace";
const UNKNOWN_PLANT_ALIAS = "unknownPlantId";
const SEND_TOGETHER_TASK = "sales:sendTogether";
const PURCHASE_COUNT = "client purchases";
const stockName = (plant: string): string => `stock of ${plant}`;

interface RequestedPage {
  page: number;
  response: Cypress.Response<ApiBody<PageOf<Sale>>>;
}

// ---- helpers (assertions stay in this step layer) -------------------------------------------

const NANOS_PER_MILLI = BigInt(1000000);
const NANOS_PER_MICRO = BigInt(1000);

/** "2026-11-17T23:59:59.123456Z" -> nanoseconds since 1970 (JS Date alone keeps only milliseconds). */
function utcNanos(instant: string, label: string): bigint {
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,9}))?Z$/.exec(instant);
  assert.isNotNull(match, `${label} "${instant}" should be a UTC instant ending in Z`);
  const [, seconds, fraction = ""] = match as RegExpExecArray;
  return BigInt(Date.parse(`${seconds}Z`)) * NANOS_PER_MILLI + BigInt(fraction.padEnd(9, "0"));
}

function assertSameInstant(actual: string, expected: string, label: string, toleranceMicros = 0): void {
  const difference = utcNanos(actual, label) - utcNanos(expected, `expected ${label}`);
  const absolute = difference < BigInt(0) ? -difference : difference;
  assert.isTrue(
    absolute <= BigInt(toleranceMicros) * NANOS_PER_MICRO,
    `${label}: "${actual}" should be "${expected}" (allowed difference ${toleranceMicros} µs, actual ${absolute} ns)`,
  );
}

function listedSales(): Cypress.Chainable<Sale[]> {
  return lastResponse<ApiBody<PageOf<Sale>>>().then((response) => response.body.data?.content ?? []);
}

/** Checks only the columns present in the feature table row. */
function assertSale(actual: Sale | undefined, expected: Record<string, string>, record: SaleRecord): void {
  const label = `sale "${expected.sale}"`;
  assert.isObject(actual, label);
  const sale = actual as Sale;
  assert.strictEqual(sale.id, record.id, `${label} id`);
  assert.strictEqual(sale.plantId, record.plantId, `${label} plantId`);
  if (expected.plant !== undefined) assert.strictEqual(sale.plantName, expected.plant, `${label} plantName`);
  if (expected.quantity !== undefined) assert.strictEqual(sale.quantity, Number(expected.quantity), `${label} quantity`);
  if (expected["unit price"] !== undefined) {
    assert.strictEqual(sale.unitPrice, Number(expected["unit price"]), `${label} unitPrice`);
  }
  if (expected.total !== undefined) assert.strictEqual(sale.totalPrice, Number(expected.total), `${label} totalPrice`);
  if (expected.customer !== undefined) assert.strictEqual(sale.customer, expected.customer, `${label} customer`);
  if (expected["customer type"] !== undefined) {
    assert.strictEqual(sale.customerType, expected["customer type"], `${label} customerType`);
  }
  if (expected["sold date"] !== undefined) assertSameInstant(sale.soldDate, expected["sold date"], `${label} soldDate`);
}

function queryFrom(table: DataTable): SaleListQuery {
  return table.rowsHash() as SaleListQuery;
}

function refsIn(cell: string): string[] {
  return cell
    .split(",")
    .map((ref) => ref.trim())
    .filter((ref) => ref !== "");
}

function raceResults(): Cypress.Chainable<TogetherResponse[]> {
  return cy.get<TogetherResponse[]>(`@${RACE_ALIAS}`);
}

function raceWinner(results: TogetherResponse[]): TogetherResponse {
  const winners = results.filter((result) => result.status === 201);
  assert.lengthOf(winners, 1, `requests answered 201 (all: ${JSON.stringify(results)})`);
  return winners[0];
}

// ---- Given (recorded baselines and other preconditions) -----------------------------------------

Given("the admin has recorded the number of sales", () => {
  adminToken().then((token) => recordSalesCount(token));
});

Given("the admin has recorded the number of sales matching {string}", (search: string) => {
  adminToken().then((token) => recordSalesCount(token, search));
});

Given("the admin has recorded the stock of plant {string}", (plant: string) => {
  adminToken()
    .then((token) => stockOf(token, plant))
    .then((stock) => recordNumber(stockName(plant), stock));
});

Given("the client has recorded the number of their purchases", () => {
  clientToken()
    .then((token) => purchaseApi.list(token, { size: 1 }))
    .then((response) => {
      assert.strictEqual(response.status, 200, "HTTP status of GET /api/client/purchases");
      recordNumber(PURCHASE_COUNT, response.body.data?.totalElements as number);
    });
});

Given("the admin has picked a positive plant ID that does not exist", () => {
  adminToken().then((token) => {
    plantApi
      .list(token, { size: MAX_PAGE_SIZE, sortBy: "name" })
      .then((response) => {
        assert.strictEqual(response.status, 200, "HTTP status of GET /api/admin/plants");
        const ids = (response.body.data?.content ?? []).map((plant) => plant.id);
        return Math.max(0, ...ids) + 1;
      })
      .then((unusedId) => {
        plantApi.getById(token, unusedId).then((response) => {
          assert.strictEqual(response.status, 404, `plant ID ${unusedId} should not exist`);
        });
        cy.wrap(unusedId, { log: false }).as(UNKNOWN_PLANT_ALIAS);
      });
  });
});

Given(
  "Admin Sales lists sale {string} as a Client sale that also appears in the purchases of {string}",
  (ref: string, username: string) => {
    saleOf(ref).then((record) => {
      adminToken()
        .then((token) => allSales(token, { search: record.plantName }))
        .then((sales) => {
          const listed = sales.find((sale) => sale.id === record.id);
          assert.isObject(listed, `sale "${ref}" (id ${record.id}) in Admin Sales`);
          assert.strictEqual(listed?.customerType, "CLIENT", `customerType of sale "${ref}"`);
          assert.strictEqual(listed?.customer, username, `customer of sale "${ref}"`);
        });
      clientTokenFor(username)
        .then((token) => allPurchases(token))
        .then((purchases) => {
          const ids = purchases.map((purchase) => purchase.id);
          assert.include(ids, record.id, `purchase IDs of "${username}"`);
        });
    });
  },
);

Given(
  "sale {string} has already been deleted once, restoring plant {string} to stock {int}",
  (ref: string, plant: string, restoredStock: number) => {
    adminToken().then((token) => {
      saleOf(ref)
        .then((record) => salesApi.remove(token, record.id))
        .then((response) => {
          assert.strictEqual(response.status, 200, `HTTP status of the first DELETE of sale "${ref}"`);
        });
      stockOf(token, plant).then((stock) => {
        assert.strictEqual(stock, restoredStock, `stock of plant "${plant}" after the first deletion`);
      });
    });
  },
);

// ---- When ------------------------------------------------------------------------------------

When("the admin lists sales with the default query", () => {
  adminToken().then((token) => salesApi.list(token).as(RESPONSE_ALIAS));
});

When("the admin lists sales with:", (table: DataTable) => {
  adminToken().then((token) => salesApi.list(token, queryFrom(table)).as(RESPONSE_ALIAS));
});

When("the admin requests sales pages {int} to {int} with:", (firstPage: number, lastPage: number, table: DataTable) => {
  const query = queryFrom(table);
  const pages: RequestedPage[] = [];
  adminToken().then((token) => {
    for (let page = firstPage; page <= lastPage; page++) {
      salesApi.list(token, { ...query, page }).then((response) => pages.push({ page, response }));
    }
  });
  cy.wrap(pages, { log: false }).as(PAGES_ALIAS);
});

When("the admin requests the in-stock plants for the sale dropdown", () => {
  adminToken().then((token) => plantApi.inStock(token).as(RESPONSE_ALIAS));
});

When("the admin sells {int} unit(s) of {string}", (quantity: number, plant: string) => {
  adminToken().then((token) => {
    plantIdOf(plant)
      .then((plantId) => salePayload(plantId, quantity))
      .then((body) => salesApi.create(token, body).as(RESPONSE_ALIAS));
  });
});

When("the admin sells {int} unit(s) of the plant with that ID", (quantity: number) => {
  adminToken().then((token) => {
    cy.get<number>(`@${UNKNOWN_PLANT_ALIAS}`)
      .then((plantId) => salePayload(plantId, quantity))
      .then((body) => salesApi.create(token, body).as(RESPONSE_ALIAS));
  });
});

When("the admin submits a sale with an empty body", () => {
  adminToken().then((token) => {
    emptySalePayload().then((body) => salesApi.create(token, body).as(RESPONSE_ALIAS));
  });
});

When("the client tries to sell {int} unit(s) of {string} through the Admin sales API", (quantity: number, plant: string) => {
  clientToken().then((token) => {
    plantIdOf(plant)
      .then((plantId) => salePayload(plantId, quantity))
      .then((body) => salesApi.create(token, body).as(RESPONSE_ALIAS));
  });
});

When("the admin and the client both try to buy the last unit of {string} at the same time", (plant: string) => {
  adminToken().then((admin) => {
    clientToken().then((client) => {
      plantIdOf(plant)
        .then((plantId) => salePayload(plantId, 1))
        .then((body) => {
          const requests: TogetherRequest[] = [
            { name: "admin", method: "POST", url: salesApi.basePath, token: admin, body },
            { name: "client", method: "POST", url: purchaseApi.basePath, token: client, body },
          ];
          cy.task<TogetherResponse[]>(SEND_TOGETHER_TASK, requests, { log: false }).as(RACE_ALIAS);
        });
    });
  });
});

When("the admin deletes sale {string}", (ref: string) => {
  adminToken().then((token) => {
    saleOf(ref).then((record) => salesApi.remove(token, record.id).as(RESPONSE_ALIAS));
  });
});

// ---- Then: lists -------------------------------------------------------------------------------

Then(
  "the sales page should report page {int}, size {int}, {int} sales in total and {int} page(s)",
  (page: number, size: number, total: number, totalPages: number) => {
    lastResponse<ApiBody<PageOf<Sale>>>().then((response) => {
      const data = response.body.data;
      assert.strictEqual(data?.page, page, "data.page");
      assert.strictEqual(data?.size, size, "data.size");
      assert.strictEqual(data?.totalElements, total, "data.totalElements");
      assert.strictEqual(data?.totalPages, totalPages, "data.totalPages");
    });
  },
);

Then("the listed sales should be, in order:", (table: DataTable) => {
  const rows = table.hashes();
  listedSales().then((listed) => {
    salesOf(rows.map((row) => row.sale)).then((records) => {
      assert.deepEqual(
        listed.map((sale) => sale.id),
        records.map((record) => record.id),
        `IDs of the listed sales, in order (expected ${rows.map((row) => row.sale).join(", ")})`,
      );
      rows.forEach((row, index) => assertSale(listed[index], row, records[index]));
    });
  });
});

Then(
  "each listed sold date should end in Z and match the time saved for that sale within {int} microsecond(s)",
  (toleranceMicros: number) => {
    listedSales().then((listed) => {
      assert.isNotEmpty(listed, "listed sales");
      listed.forEach((sale) => {
        saleWithId(sale.id).then((record) => {
          assertSameInstant(sale.soldDate, record.soldDate, `soldDate of sale ${sale.id}`, toleranceMicros);
        });
      });
    });
  },
);

Then("the total number of listed sales should be {int}", (expectedTotal: number) => {
  lastResponse<ApiBody<PageOf<Sale>>>().then((response) => {
    assert.strictEqual(response.body.data?.totalElements, expectedTotal, "data.totalElements");
  });
});

Then(
  "every sales page response should have content type {string}, status code {int} and message {string}",
  (expectedType: string, expectedStatus: number, expectedMessage: string) => {
    cy.get<RequestedPage[]>(`@${PAGES_ALIAS}`).then((pages) => {
      pages.forEach(({ page, response }) => {
        assert.strictEqual(mediaType(response.headers["content-type"]), expectedType, `Content-Type of page ${page}`);
        assert.strictEqual(response.status, expectedStatus, `HTTP status of page ${page}`);
        assert.strictEqual(response.body.success, true, `'success' flag of page ${page}`);
        assert.strictEqual(response.body.message, expectedMessage, `'message' of page ${page}`);
      });
    });
  },
);

Then("the sales pages should contain, in order:", (table: DataTable) => {
  cy.get<RequestedPage[]>(`@${PAGES_ALIAS}`).then((pages) => {
    table.hashes().forEach((row) => {
      const requested = pages.find((entry) => entry.page === Number(row.page));
      assert.isObject(requested, `response for page ${row.page}`);
      const content = requested?.response.body.data?.content ?? [];
      const quantities = refsIn(row.quantities).map(Number);
      assert.deepEqual(content.map((sale) => sale.quantity), quantities, `quantities on page ${row.page}`);
      salesOf(refsIn(row.sales)).then((records) => {
        assert.deepEqual(
          content.map((sale) => sale.id),
          records.map((record) => record.id),
          `sale IDs on page ${row.page} (expected ${row.sales || "none"})`,
        );
      });
    });
  });
});

Then("no sale should appear on more than one page", () => {
  cy.get<RequestedPage[]>(`@${PAGES_ALIAS}`).then((pages) => {
    const ids = pages.flatMap(({ response }) => (response.body.data?.content ?? []).map((sale) => sale.id));
    assert.strictEqual(new Set(ids).size, ids.length, `sale IDs across all pages: ${ids.join(", ")}`);
  });
});

Then(
  "every sales page should report its requested page, size {int}, {int} sales in total and {int} pages",
  (size: number, total: number, totalPages: number) => {
    cy.get<RequestedPage[]>(`@${PAGES_ALIAS}`).then((pages) => {
      pages.forEach(({ page, response }) => {
        const data = response.body.data;
        assert.strictEqual(data?.page, page, `data.page of page ${page}`);
        assert.strictEqual(data?.size, size, `data.size of page ${page}`);
        assert.strictEqual(data?.totalElements, total, `data.totalElements of page ${page}`);
        assert.strictEqual(data?.totalPages, totalPages, `data.totalPages of page ${page}`);
      });
    });
  },
);

Then("the in-stock plants should be, in order:", (table: DataTable) => {
  const rows = table.hashes();
  lastResponse<ApiBody<PlantOption[]>>().then((response) => {
    const options = response.body.data ?? [];
    assert.deepEqual(
      options.map((option) => option.name),
      rows.map((row) => row.name),
      "in-stock plant names, in order",
    );
    rows.forEach((row, index) => {
      const option = options[index];
      plantIdOf(row.name).then((id) => {
        assert.strictEqual(option.id, id, `id of "${row.name}"`);
        assert.strictEqual(option.price, Number(row.price), `price of "${row.name}"`);
        assert.strictEqual(option.quantity, Number(row.quantity), `quantity of "${row.name}"`);
        assert.strictEqual(option.label, row.label, `label of "${row.name}"`);
      });
    });
  });
});

Then("plant {string} should not be among the in-stock plants", (plant: string) => {
  lastResponse<ApiBody<PlantOption[]>>().then((response) => {
    const options = response.body.data ?? [];
    plantIdOf(plant).then((id) => {
      assert.notInclude(options.map((option) => option.id), id, `IDs of the in-stock plants (plant "${plant}")`);
      assert.notInclude(options.map((option) => option.name), plant, "names of the in-stock plants");
    });
  });
});

// ---- Then: a new sale ----------------------------------------------------------------------------

Then(
  "the returned sale should be a new Admin sale of {int} {string} at unit price {float} and total {float}",
  (quantity: number, plant: string, unitPrice: number, total: number) => {
    lastResponse<ApiBody<Sale>>().then((response) => {
      const sale = response.body.data;
      assert.isObject(sale, "returned sale");
      assert.isNumber(sale?.id, "returned sale id");
      plantIdOf(plant).then((plantId) => assert.strictEqual(sale?.plantId, plantId, "returned sale plantId"));
      assert.strictEqual(sale?.plantName, plant, "returned sale plantName");
      assert.strictEqual(sale?.quantity, quantity, "returned sale quantity");
      assert.strictEqual(sale?.unitPrice, unitPrice, "returned sale unitPrice");
      assert.strictEqual(sale?.totalPrice, total, "returned sale totalPrice");
      utcNanos(sale?.soldDate ?? "", "returned sale soldDate");
      assert.strictEqual(sale?.customer, ADMIN_CUSTOMER, "returned sale customer");
      assert.strictEqual(sale?.customerType, "ADMIN", "returned sale customerType");
    });
  },
);

Then("the sales matching {string} should include the new sale and be one more than recorded", (search: string) => {
  lastResponse<ApiBody<Sale>>().then((response) => {
    const newId = response.body.data?.id;
    recordedSalesCount(search).then((baseline) => {
      adminToken()
        .then((token) => allSales(token, { search }))
        .then((sales) => {
          assert.include(sales.map((sale) => sale.id), newId, `IDs of the sales matching "${search}"`);
          assert.strictEqual(sales.length, baseline + 1, `number of sales matching "${search}"`);
        });
    });
  });
});

// ---- Then: nothing changed -------------------------------------------------------------------------

Then("the number of sales should be the recorded number", () => {
  recordedSalesCount().then((baseline) => {
    adminToken()
      .then((token) => salesCount(token))
      .then((count) => assert.strictEqual(count, baseline, "number of sales (data.totalElements)"));
  });
});

Then("plant {string} should still have its recorded stock", (plant: string) => {
  recordedNumber(stockName(plant)).then((baseline) => {
    adminToken()
      .then((token) => stockOf(token, plant))
      .then((stock) => assert.strictEqual(stock, baseline, `stock of plant "${plant}"`));
  });
});

// ---- Then: simultaneous requests (TC_API_SALES_012) ------------------------------------------

Then("both sale requests should return content type {string}", (expectedType: string) => {
  raceResults().then((results) => {
    assert.sameMembers(results.map((result) => result.name), ["admin", "client"], "sale request roles");
    results.forEach((result) => {
      assert.strictEqual(mediaType(result.contentType), expectedType, `Content-Type of the ${result.name} request`);
    });
  });
});

Then("exactly one of the two requests should succeed with status code {int}", (expectedStatus: number) => {
  raceResults().then((results) => {
    const winners = results.filter((result) => result.status === expectedStatus);
    assert.lengthOf(winners, 1, `requests answered ${expectedStatus} (all: ${JSON.stringify(results)})`);
  });
});

Then(
  "the winning request should be successful with message {string} for the admin or {string} for the client",
  (adminMessage: string, clientMessage: string) => {
    raceResults().then((results) => {
      const winner = raceWinner(results);
      assert.strictEqual(winner.body.success, true, `'success' flag of the ${winner.name} request`);
      const expected = winner.name === "admin" ? adminMessage : clientMessage;
      assert.strictEqual(winner.body.message, expected, `'message' of the ${winner.name} request`);
    });
  },
);

Then(
  "the other request should fail with status code {int} and message {string}",
  (expectedStatus: number, expectedMessage: string) => {
    raceResults().then((results) => {
      const winner = raceWinner(results);
      const loser = results.find((result) => result !== winner) as TogetherResponse;
      assert.strictEqual(loser.status, expectedStatus, `HTTP status of the ${loser.name} request`);
      assert.strictEqual(loser.body.success, false, `'success' flag of the ${loser.name} request`);
      assert.strictEqual(loser.body.message, expectedMessage, `'message' of the ${loser.name} request`);
    });
  },
);

Then("exactly one new {string} sale should be listed, with the customer type of the winner", (plant: string) => {
  raceResults().then((results) => {
    const winner = raceWinner(results);
    const winnerId = (winner.body.data as { id: number }).id;
    const winnerType: CustomerType = winner.name === "admin" ? "ADMIN" : "CLIENT";
    recordedSalesCount(plant).then((baseline) => {
      adminToken()
        .then((token) => allSales(token, { search: plant }))
        .then((sales) => {
          assert.strictEqual(sales.length, baseline + 1, `number of sales matching "${plant}"`);
          const newSale = sales.find((sale) => sale.id === winnerId);
          assert.isObject(newSale, `the winning ${winner.name} sale (id ${winnerId}) in Admin Sales`);
          assert.strictEqual(newSale?.customerType, winnerType, "customerType of the new sale");
        });
    });
  });
});

Then("the client's purchase count should have grown by one only if the client won", () => {
  raceResults().then((results) => {
    const clientWon = raceWinner(results).name === "client";
    recordedNumber(PURCHASE_COUNT).then((baseline) => {
      clientToken()
        .then((token) => purchaseApi.list(token, { size: 1 }))
        .then((response) => {
          assert.strictEqual(response.status, 200, "HTTP status of GET /api/client/purchases");
          const expected = clientWon ? baseline + 1 : baseline;
          assert.strictEqual(response.body.data?.totalElements, expected, "the Client's purchase count");
        });
    });
  });
});

// ---- Then: deleted sales -------------------------------------------------------------------------

Then(
  "sale {string} should not be listed in any page of Admin sales matching {string}",
  (ref: string, search: string) => {
    saleOf(ref).then((record) => {
      adminToken()
        .then((token) => allSales(token, { search }))
        .then((sales) => {
          assert.notInclude(sales.map((sale) => sale.id), record.id, `IDs of the sales matching "${search}"`);
        });
    });
  },
);

Then("sale {string} should not be in any page of the purchases of {string}", (ref: string, username: string) => {
  saleOf(ref).then((record) => {
    clientTokenFor(username)
      .then((token) => allPurchases(token))
      .then((purchases) => {
        assert.notInclude(purchases.map((purchase) => purchase.id), record.id, `purchase IDs of "${username}"`);
      });
  });
});

Then("sale {string} should still be in the purchases of {string}", (ref: string, username: string) => {
  saleOf(ref).then((record) => {
    clientTokenFor(username)
      .then((token) => allPurchases(token))
      .then((purchases) => {
        assert.include(purchases.map((purchase) => purchase.id), record.id, `purchase IDs of "${username}"`);
      });
  });
});
