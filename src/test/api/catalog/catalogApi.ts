// Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
// API client for the public plant catalog and a plant's buy information (SRS 7.3 – 7.5).
// Sends requests and returns the response – no assertions here. Purchases are in purchaseApi.ts.

import { apiRequest, ApiResponse, PageOf } from "@api/common/apiClient";

export interface CatalogPlant {
  id: number;
  name: string;
  price: number;
  categoryId: number;
  categoryName: string;
  parentCategoryName: string | null;
  /** "Main category > Sub-category" */
  categoryPath: string;
  stockStatus: string;
  stockLabel: string;
  /** Only revealed while the stock is between 1 and 4 (SRS 7.3, Stock Display Rules). */
  availableQuantity?: number | null;
  canBuy: boolean;
}

export interface BuyInformation {
  plantId: number;
  plantName: string;
  unitPrice: number;
  availableStock: number;
  outOfStock: boolean;
}

export type CatalogQuery = Partial<{
  search: string;
  categoryId: number;
  page: number;
  size: number;
  sortBy: string;
  sortDir: string;
}>;

class CatalogApi {
  private readonly publicPath = "/api/client/public/plants";
  private readonly clientPath = "/api/client/plants";

  list(query: CatalogQuery = {}): Cypress.Chainable<ApiResponse<PageOf<CatalogPlant>>> {
    return apiRequest<PageOf<CatalogPlant>>({ method: "GET", url: this.publicPath, qs: query });
  }

  getById(id: number): Cypress.Chainable<ApiResponse<CatalogPlant>> {
    return apiRequest<CatalogPlant>({ method: "GET", url: `${this.publicPath}/${id}` });
  }

  /** Client only: leave the token out to send the request as a guest. */
  buyInfo(id: number, token?: string): Cypress.Chainable<ApiResponse<BuyInformation>> {
    return apiRequest<BuyInformation>({ method: "GET", url: `${this.clientPath}/${id}/buy-info`, token });
  }
}

/** One shared instance – no need to create the client again in every step. */
export const catalogApi = new CatalogApi();
