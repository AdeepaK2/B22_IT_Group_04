// Area: SAL – Sales Management (owner: Nethmal, 224065F).
// Test-data helpers for Sales preconditions: build sale payloads from the JSON templates, create Admin sales
// and Client purchases, move a sale to a fixed sold time, and read sales back for the checks.
// deleteAllSales() was first added by 224110P (Category) for clean-up.

import { Purchase, purchaseApi } from "../../api/catalog/purchaseApi";
import { clientAuthApi, RegisterRequest } from "../../api/client-auth/clientAuthApi";
import { ApiResponse, MAX_PAGE_SIZE } from "../../api/common/apiClient";
import { Sale, SaleListQuery, SaleRequest, salesApi } from "../../api/sales/salesApi";
import { saleAlias } from "../common/aliases";
import { loginAsClient } from "../common/auth";
import { plantIdOf } from "../plant/plantData";

const SALE_PAYLOAD = "payloads/sales/sale.json";
const EMPTY_SALE_PAYLOAD = "payloads/sales/sale-empty.json";
const CLIENT_ACCOUNT_PAYLOAD = "payloads/sales/client-account.json";

/** Node task (support/sales/salesTasks.ts) that moves a sale to a fixed sold time. */
export const SET_SOLD_AT_TASK = "sales:setSoldAt";

/** Customer shown for sales made in the Admin App (SRS 6.5.1). */
export const ADMIN_CUSTOMER = "Admin";

/** A sale created in the scenario, with the values the Admin Sales list should show for it. */
export type SaleRecord = Omit<Sale, "customerId">;

/**
 * One row of "the following sales exist, oldest first:".
 * sale    – optional reference used by later steps (defaults to the plant name)
 * customer – "Admin" for an Admin sale, otherwise the username of the Client who buys it
 * sold at – optional UTC instant, e.g. 2026-11-26T08:12:00Z
 */
export interface SaleRow {
  sale?: string;
  plant: string;
  quantity: string;
  customer: string;
  "sold at"?: string;
}

// ---- payloads ----------------------------------------------------------------------------------

/** Reads the request template and fills in only the values this request needs. */
export function salePayload(plantId: number, quantity: number): Cypress.Chainable<SaleRequest> {
  return cy.fixture<SaleRequest>(SALE_PAYLOAD).then((template): SaleRequest => ({ ...template, plantId, quantity }));
}

/** A request body with no fields at all (TC_API_SALES_008). */
export function emptySalePayload(): Cypress.Chainable<SaleRequest> {
  return cy.fixture<SaleRequest>(EMPTY_SALE_PAYLOAD);
}

// ---- Client accounts ---------------------------------------------------------------------------

function clientAccount(username: string): Cypress.Chainable<RegisterRequest> {
  return cy.fixture<RegisterRequest>(CLIENT_ACCOUNT_PAYLOAD).then((template) => ({
    ...template,
    username,
    email: template.email.replace("{username}", username),
  }));
}

/**
 * Logs in as the given Client and yields the token. The seeded Client uses its configured password;
 * any other username (qa_buyer, api_buyer …) is registered first if it does not exist yet. The account is
 * registered the way the Client App's Register page does it: users cannot be deleted, so it is reused.
 */
export function clientTokenFor(username: string): Cypress.Chainable<string> {
  if (username === Cypress.expose("clientUser")) {
    return loginAsClient().then((login) => login.token);
  }
  return clientAccount(username).then((account) => {
    clientAuthApi.register(account, true).then((registered) => {
      // 201 = new account, 409 = it already exists from an earlier run.
      if (registered.status !== 201 && registered.status !== 409) {
        throw new Error(
          `Precondition failed: could not register Client "${username}": ` +
            `HTTP ${registered.status} – ${JSON.stringify(registered.body)}`,
        );
      }
    });
    return clientAuthApi.login(username, account.password).then((response) => {
      if (response.status !== 200 || !response.body.data) {
        throw new Error(
          `Precondition failed: Client "${username}" could not log in: HTTP ${response.status} – ${response.body.message}`,
        );
      }
      return response.body.data.token;
    });
  });
}

// ---- creating sales ------------------------------------------------------------------------------

function created<T>(response: ApiResponse<T>, what: string): T {
  if (response.status !== 201 || !response.body.data) {
    throw new Error(`Precondition failed: could not create ${what}: HTTP ${response.status} – ${JSON.stringify(response.body)}`);
  }
  return response.body.data;
}

function adminRecord(sale: Sale): SaleRecord {
  const { customerId, ...record } = sale;
  return record;
}

function clientRecord(purchase: Purchase, username: string): SaleRecord {
  const { purchaseDate, ...rest } = purchase;
  return { ...rest, soldDate: purchaseDate, customer: username, customerType: "CLIENT" };
}

/**
 * The API always stamps a new sale with the current time, so dated fixtures move sales.sold_at
 * in the test database through a Node task.
 */
export function setSoldAt(saleId: number, soldAt: string): void {
  cy.task<number>(SET_SOLD_AT_TASK, { saleId, soldAt }).then((changedRows) => {
    if (changedRows !== 1) {
      throw new Error(`Precondition failed: could not set the sold time of sale ${saleId} to ${soldAt}`);
    }
  });
}

function remember(ref: string, record: SaleRecord, soldAt: string | undefined): void {
  if (soldAt) {
    setSoldAt(record.id, soldAt);
  }
  const saved: SaleRecord = soldAt ? { ...record, soldDate: soldAt } : record;
  cy.wrap(saved, { log: false }).as(saleAlias(ref));
  cy.wrap(saved, { log: false }).as(saleIdAlias(saved.id));
}

const saleIdAlias = (id: number): string => saleAlias(`id ${id}`);

/** Creates one Admin sale or Client purchase and remembers it under its reference. */
export function createSale(adminToken: string, row: SaleRow): void {
  const ref = row.sale || row.plant;
  const soldAt = row["sold at"] || undefined;
  plantIdOf(row.plant)
    .then((plantId) => salePayload(plantId, Number(row.quantity)))
    .then((body) => {
      if (row.customer === ADMIN_CUSTOMER) {
        salesApi.create(adminToken, body).then((response) => {
          remember(ref, adminRecord(created(response, `Admin sale "${ref}"`)), soldAt);
        });
      } else {
        clientTokenFor(row.customer)
          .then((clientToken) => purchaseApi.buy(clientToken, body))
          .then((response) => {
            remember(ref, clientRecord(created(response, `purchase "${ref}" by ${row.customer}`), row.customer), soldAt);
          });
      }
    });
}

// ---- reading sales back --------------------------------------------------------------------------

/** A sale created earlier in this scenario. */
export function saleOf(ref: string): Cypress.Chainable<SaleRecord> {
  return cy.get<SaleRecord>(`@${saleAlias(ref)}`);
}

/** A sale created earlier in this scenario, found by the ID the API gave it. */
export function saleWithId(id: number): Cypress.Chainable<SaleRecord> {
  return cy.get<SaleRecord>(`@${saleIdAlias(id)}`);
}

/** The sales created under these references, in the same order. */
export function salesOf(refs: string[]): Cypress.Chainable<SaleRecord[]> {
  const records: SaleRecord[] = [];
  refs.forEach((ref) => saleOf(ref).then((record) => records.push(record)));
  return cy.wrap(records, { log: false });
}

/** Every sale matching the query, following all pages. */
export function allSales(token: string, query: SaleListQuery = {}): Cypress.Chainable<Sale[]> {
  const sales: Sale[] = [];
  const readPage = (page: number): void => {
    salesApi.list(token, { ...query, page, size: MAX_PAGE_SIZE }).then((response) => {
      const data = response.body.data;
      if (response.status !== 200 || !data) {
        throw new Error(`Could not list sales (${JSON.stringify(query)}): HTTP ${response.status}`);
      }
      sales.push(...data.content);
      if (page < data.totalPages) {
        readPage(page + 1);
      }
    });
  };
  readPage(1);
  return cy.wrap(sales, { log: false });
}

/** Number of sales matching the search (all sales when search is empty). */
export function salesCount(token: string, search = ""): Cypress.Chainable<number> {
  const query: SaleListQuery = search ? { search, size: 1 } : { size: 1 };
  return salesApi.list(token, query).then((response) => {
    if (response.status !== 200 || !response.body.data) {
      throw new Error(`Could not count sales matching "${search}": HTTP ${response.status}`);
    }
    return response.body.data.totalElements;
  });
}

// ---- recorded baselines ("record the baseline sales count" in the test cases) ----------------------

const baselineAlias = (what: string): string => `baseline_${what.replace(/[^A-Za-z0-9]+/g, "_")}`;

/** Remembers how many sales match the search now (all sales when search is empty). */
export function recordSalesCount(token: string, search = ""): void {
  salesCount(token, search).then((count) => cy.wrap(count, { log: false }).as(baselineAlias(`sales ${search}`)));
}

export function recordedSalesCount(search = ""): Cypress.Chainable<number> {
  return cy.get<number>(`@${baselineAlias(`sales ${search}`)}`);
}

/** Remembers any other number under a name, e.g. a plant's stock or a Client's purchase count. */
export function recordNumber(name: string, value: number): void {
  cy.wrap(value, { log: false }).as(baselineAlias(name));
}

export function recordedNumber(name: string): Cypress.Chainable<number> {
  return cy.get<number>(`@${baselineAlias(name)}`);
}

/** Every purchase in the Client's purchase list, following all pages. */
export function allPurchases(clientToken: string): Cypress.Chainable<Purchase[]> {
  const purchases: Purchase[] = [];
  const readPage = (page: number): void => {
    purchaseApi.list(clientToken, { page, size: MAX_PAGE_SIZE }).then((response) => {
      const data = response.body.data;
      if (response.status !== 200 || !data) {
        throw new Error(`Could not list the Client's purchases: HTTP ${response.status}`);
      }
      purchases.push(...data.content);
      if (page < data.totalPages) {
        readPage(page + 1);
      }
    });
  };
  readPage(1);
  return cy.wrap(purchases, { log: false });
}

// ---- clean-up --------------------------------------------------------------------------------------

/** Deletes every sale (a plant with sales records cannot be deleted). */
export function deleteAllSales(token: string): void {
  salesApi.list(token, { size: MAX_PAGE_SIZE }).then((response) => {
    if (response.status !== 200 || !response.body.data) {
      throw new Error(`Clean-up failed: could not list sales: HTTP ${response.status}`);
    }
    const sales = response.body.data.content;
    if (sales.length === 0) {
      return;
    }
    sales.forEach((sale) => {
      salesApi.remove(token, sale.id).then((deleted) => {
        if (deleted.status !== 200) {
          throw new Error(
            `Clean-up failed: could not delete sale ${sale.id} of "${sale.plantName}": ` +
              `HTTP ${deleted.status} – ${deleted.body.message}`,
          );
        }
      });
    });
    deleteAllSales(token);
  });
}
