// Area: REG – Client Registration & Login (owner: Dinusha).
// Minimal method added by 224110P (Category) for TC_API_CAT_015 (a Client token must be refused).
// Extend THIS file (register, logout, me …) – do not create another client auth client.

import { apiRequest, ApiResponse } from "../common/apiClient";
import { LoginData } from "../admin/adminAuthApi";

export interface ClientRegistrationRequest {
  fullName: string;
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
}

class ClientAuthApi {
  private readonly loginPath = "/api/client/public/auth/login";
  private readonly registerPath = "/api/client/public/auth/register";

  login(username: string, password: string): Cypress.Chainable<ApiResponse<LoginData>> {
    return apiRequest<LoginData>({ method: "POST", url: this.loginPath, body: { username, password } });
  }

  register(body: ClientRegistrationRequest): Cypress.Chainable<ApiResponse<unknown>> {
    return apiRequest<unknown>({ method: "POST", url: this.registerPath, body });
  }
}

export const clientAuthApi = new ClientAuthApi();
