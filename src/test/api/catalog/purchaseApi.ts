// Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
// Minimal methods added by 224065F (Sales): Client purchases are listed in Admin Sales and share its
// inventory (SRS 6.5.1, 7.5–7.6), so Sales preconditions buy plants as a Client and read the purchase list.
// Extend THIS file (buy-info, purchase details …) – do not create another purchase client.

import { apiRequest, ApiResponse, PageOf } from "@api/common/apiClient";

export interface Purchase {
  id: number;
  plantId: number;
  plantName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  /** UTC instant. */
  purchaseDate: string;
}

export type PurchaseRequest = Partial<{
  plantId: number;
  quantity: number;
}>;

export type PurchaseListQuery = Partial<{
  page: number;
  size: number;
  sortBy: "purchaseDate" | "plantName" | "quantity" | "totalPrice";
  sortDir: "asc" | "desc";
}>;

class PurchaseApi {
  /** Public so a Node task can send the same request (see support/sales/salesTasks.ts). */
  readonly basePath = "/api/client/purchases";

  buy(token: string, body: PurchaseRequest): Cypress.Chainable<ApiResponse<Purchase>> {
    return apiRequest<Purchase>({ method: "POST", url: this.basePath, token, body });
  }

  list(token: string, query: PurchaseListQuery = {}): Cypress.Chainable<ApiResponse<PageOf<Purchase>>> {
    return apiRequest<PageOf<Purchase>>({ method: "GET", url: this.basePath, token, qs: query });
  }
}

export const purchaseApi = new PurchaseApi();
