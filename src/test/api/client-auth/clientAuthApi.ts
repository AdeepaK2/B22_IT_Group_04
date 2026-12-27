// Area: REG – Client Registration & Login (owner: Dinusha).
// Minimal method added by 224110P (Category) for TC_API_CAT_015 (a Client token must be refused).
// register() added by 224065F (Sales) to create the Client accounts named in Sales test data (qa_buyer …).
// Extend THIS file (logout, me …) – do not create another client auth client.

import { apiRequest, ApiResponse, WEB_PAGE_HEADERS } from "@api/common/apiClient";
import { LoginData } from "@api/admin/adminAuthApi";

export interface RegisterRequest {
  fullName: string;
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
}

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

<<<<<<< HEAD
  register(body: ClientRegistrationRequest): Cypress.Chainable<ApiResponse<unknown>> {
    return apiRequest<unknown>({ method: "POST", url: this.registerPath, body });
=======
  /** fromWebPage = true sends the request exactly as the Client App's Register page does. */
  register(body: RegisterRequest, fromWebPage = false): Cypress.Chainable<ApiResponse<unknown>> {
    const headers = fromWebPage ? { ...WEB_PAGE_HEADERS } : undefined;
    return apiRequest<unknown>({ method: "POST", url: this.registerPath, body: { ...body }, headers });
>>>>>>> origin/main
  }
}

export const clientAuthApi = new ClientAuthApi();
