// Area: PLT – Plant Management (owner: Prakasan.R, 224152U).
// API client for /api/admin/plants (SRS 6.4). Sends requests and returns the response – no assertions here.
// create / list / remove were first added by 224110P (Category) for preconditions and clean-up.

import { apiRequest, ApiResponse, PageOf } from "@api/common/apiClient";

export interface Plant {
  id: number;
  name: string;
  categoryId: number;
  categoryName: string;
  parentCategoryId: number | null;
  parentCategoryName: string | null;
  price: number;
  quantity: number;
  lowStock: boolean;
}

export interface PlantRequest {
  name: string;
  categoryId: number;
  price: number;
  quantity: number;
}

/** Entry of the Sell Plant dropdown, GET /api/admin/plants/in-stock (SRS 6.5.2). Added by 224065F (Sales). */
export interface PlantOption {
  id: number;
  name: string;
  price: number;
  quantity: number;
  /** "{Plant name} (Stock: {X})" */
  label: string;
}

/** Query parameters of GET /api/admin/plants (Swagger: search, categoryId, page, size, sortBy, sortDir). */
export type PlantListQuery = Partial<{
  search: string;
  categoryId: number;
  page: number;
  size: number;
  sortBy: "name" | "price" | "quantity";
  sortDir: "asc" | "desc";
}>;

class PlantApi {
  private readonly basePath = "/api/admin/plants";

  /**
   * body is usually a PlantRequest built from payloads/plant/plant.json. A raw JSON string is also accepted,
   * because a JS number cannot carry values such as 10000.00 or 10.501 exactly as the test case sends them.
   */
  create(token: string, body: PlantRequest | string): Cypress.Chainable<ApiResponse<Plant>> {
    return apiRequest<Plant>({ method: "POST", url: this.basePath, token, body });
  }

  getById(token: string, id: number | string): Cypress.Chainable<ApiResponse<Plant>> {
    return apiRequest<Plant>({ method: "GET", url: `${this.basePath}/${id}`, token });
  }

  update(token: string, id: number, body: PlantRequest | string): Cypress.Chainable<ApiResponse<Plant>> {
    return apiRequest<Plant>({ method: "PUT", url: `${this.basePath}/${id}`, token, body });
  }

  remove(token: string, id: number): Cypress.Chainable<ApiResponse<never>> {
    return apiRequest<never>({ method: "DELETE", url: `${this.basePath}/${id}`, token });
  }

  list(token: string | undefined, query: PlantListQuery = {}): Cypress.Chainable<ApiResponse<PageOf<Plant>>> {
    return apiRequest<PageOf<Plant>>({ method: "GET", url: this.basePath, token, qs: query });
  }

  /** Added by 224065F (Sales): plants with stock > 0 for the Sell Plant dropdown. */
  inStock(token: string): Cypress.Chainable<ApiResponse<PlantOption[]>> {
    return apiRequest<PlantOption[]>({ method: "GET", url: `${this.basePath}/in-stock`, token });
  }
}

/** One shared instance – no need to create the client again in every step. */
export const plantApi = new PlantApi();
