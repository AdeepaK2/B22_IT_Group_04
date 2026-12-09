// Area: SAL – Sales Management (owner: Nethmal).
// Minimal methods added by 224110P (Category) for clean-up only: a plant with sales records
// cannot be deleted, so sales must go first. Extend THIS file – do not create another sales client.

import { apiRequest, ApiResponse, PageOf } from "../common/apiClient";

export interface Sale {
  id: number;
  plantId: number;
  plantName: string;
  quantity: number;
}

class SalesApi {
  private readonly basePath = "/api/admin/sales";

  list(token: string, query: Record<string, string | number> = {}): Cypress.Chainable<ApiResponse<PageOf<Sale>>> {
    return apiRequest<PageOf<Sale>>({ method: "GET", url: this.basePath, token, qs: query });
  }

  remove(token: string, id: number): Cypress.Chainable<ApiResponse<never>> {
    return apiRequest<never>({ method: "DELETE", url: `${this.basePath}/${id}`, token });
  }
}

export const salesApi = new SalesApi();
