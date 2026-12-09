// Area: PLT – Plant Management (owner: Renulucshmi).
// Minimal methods added by 224110P (Category) for preconditions ("plant X belongs to category Y")
// and for clean-up. Extend THIS file (getById, update …) – do not create another plant client.

import { apiRequest, ApiResponse, PageOf } from "../common/apiClient";

export interface Plant {
  id: number;
  name: string;
  categoryId: number;
  categoryName: string;
  price: number;
  quantity: number;
}

export interface PlantRequest {
  name: string;
  categoryId: number;
  price: number;
  quantity: number;
}

class PlantApi {
  private readonly basePath = "/api/admin/plants";

  create(token: string, body: PlantRequest): Cypress.Chainable<ApiResponse<Plant>> {
    return apiRequest<Plant>({ method: "POST", url: this.basePath, token, body });
  }

  list(token: string, query: Record<string, string | number> = {}): Cypress.Chainable<ApiResponse<PageOf<Plant>>> {
    return apiRequest<PageOf<Plant>>({ method: "GET", url: this.basePath, token, qs: query });
  }

  remove(token: string, id: number): Cypress.Chainable<ApiResponse<never>> {
    return apiRequest<never>({ method: "DELETE", url: `${this.basePath}/${id}`, token });
  }
}

export const plantApi = new PlantApi();
