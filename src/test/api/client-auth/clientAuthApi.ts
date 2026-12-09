// Area: REG – Client Registration & Login (owner: Dinusha).
// Minimal method added by 224110P (Category) for TC_API_CAT_015 (a Client token must be refused).
// Extend THIS file (register, logout, me …) – do not create another client auth client.

import { apiRequest, ApiResponse } from "../common/apiClient";
import { LoginData } from "../admin/adminAuthApi";

class ClientAuthApi {
  private readonly loginPath = "/api/client/public/auth/login";

  login(username: string, password: string): Cypress.Chainable<ApiResponse<LoginData>> {
    return apiRequest<LoginData>({ method: "POST", url: this.loginPath, body: { username, password } });
  }
}

export const clientAuthApi = new ClientAuthApi();
