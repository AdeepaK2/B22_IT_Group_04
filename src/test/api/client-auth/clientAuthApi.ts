// Area: REG – Client Registration & Login (owner: Dinusha, 225034T).
// API client for Client authentication and registration endpoints (SRS 7.1, 7.2).
// Sends requests and returns the response – no assertions here.

import { apiRequest, ApiResponse, WEB_PAGE_HEADERS } from "@api/common/apiClient";
import { LoginData } from "@api/admin/adminAuthApi";

export interface RegisterRequest {
  fullName: string;
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
}

export type RegisterPayload = Partial<RegisterRequest> & { role?: string };

export interface RegisteredUser {
  id: number;
  username: string;
  fullName: string;
  email: string;
  role: string;
  status: string;
  registeredAt: string;
}

class ClientAuthApi {
  private readonly loginPath = "/api/client/public/auth/login";
  private readonly registerPath = "/api/client/public/auth/register";

  login(username: string, password: string): Cypress.Chainable<ApiResponse<LoginData>> {
    return apiRequest<LoginData>({ method: "POST", url: this.loginPath, body: { username, password } });
  }

  /**
   * Sends POST /api/client/public/auth/register.
   * fromWebPage = true adds X-Requested-With: XMLHttpRequest (as the Client App's Register page does)
   * for precondition account setup; direct API tests leave it false.
   */
  register(
    body: RegisterPayload,
    fromWebPage = false,
    token?: string,
  ): Cypress.Chainable<ApiResponse<RegisteredUser>> {
    const headers = fromWebPage ? { ...WEB_PAGE_HEADERS } : undefined;
    return apiRequest<RegisteredUser>({
      method: "POST",
      url: this.registerPath,
      token,
      body: { ...body },
      headers,
    });
  }
}

export const clientAuthApi = new ClientAuthApi();
