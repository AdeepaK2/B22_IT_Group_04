// Area: SAL – Sales Management (owner: Nethmal, 224065F).
// API client for /api/admin/sales (SRS 6.5). Sends requests and returns the response – no assertions here.
// list / remove were first added by 224110P (Category) for clean-up.

import { apiRequest, ApiResponse, PageOf } from "@api/common/apiClient";

export type CustomerType = "ADMIN" | "CLIENT";

/** One record of the Admin Sales list: an Admin sale or a Client purchase (SRS 6.5.1). */
export interface Sale {
  id: number;
  plantId: number;
  plantName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  /** UTC instant, e.g. "2026-11-26T08:12:00Z". */
  soldDate: string;
  /** The Client's username, or "Admin". */
  customer: string;
  customerType: CustomerType;
  customerId: number | null;
}

/** Body of POST /api/admin/sales. Fields are optional so negative tests can leave them out. */
export type SaleRequest = Partial<{
  plantId: number;
  quantity: number;
}>;

/** Query parameters of GET /api/admin/sales (Swagger). Dates are yyyy-MM-dd. */
export type SaleListQuery = Partial<{
  search: string;
  customerType: CustomerType;
  soldFrom: string;
  soldTo: string;
  page: number;
  size: number;
  sortBy: "soldDate" | "plantName" | "quantity" | "totalPrice";
  sortDir: "asc" | "desc";
}>;

class SalesApi {
  /** Public so a Node task can send the same request (see support/sales/salesTasks.ts). */
  readonly basePath = "/api/admin/sales";

  create(token: string, body: SaleRequest): Cypress.Chainable<ApiResponse<Sale>> {
    return apiRequest<Sale>({ method: "POST", url: this.basePath, token, body });
  }

  list(token: string, query: SaleListQuery = {}): Cypress.Chainable<ApiResponse<PageOf<Sale>>> {
    return apiRequest<PageOf<Sale>>({ method: "GET", url: this.basePath, token, qs: query });
  }

  remove(token: string, id: number): Cypress.Chainable<ApiResponse<never>> {
    return apiRequest<never>({ method: "DELETE", url: `${this.basePath}/${id}`, token });
  }
}

/** One shared instance – no need to create the client again in every step. */
export const salesApi = new SalesApi();
