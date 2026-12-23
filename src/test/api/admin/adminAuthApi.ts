// Area: ADM – Admin Access, Dashboard & Users (owner: Lasitha).
// Minimal method added by 224110P (Category) because every Admin test needs a login precondition.
// Extend THIS file (logout, dashboard, users …) – do not create another admin auth client.

import { apiRequest, ApiResponse } from "@api/common/apiClient";

export interface LoginData {
  token: string;
  tokenType: string;
  expiresAt: string;
  user: { username: string; fullName: string };
}

class AdminAuthApi {
  private readonly loginPath = "/api/admin/auth/login";

  login(username: string, password: string): Cypress.Chainable<ApiResponse<LoginData>> {
    return apiRequest<LoginData>({ method: "POST", url: this.loginPath, body: { username, password } });
  }
}

export const adminAuthApi = new AdminAuthApi();
