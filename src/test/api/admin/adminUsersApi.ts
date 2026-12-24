// Area: ADM – Admin Access, Dashboard & Users (owner: Lasitha, 224129G).
// API client for /api/admin/users (SRS 6.6). Sends requests and returns the response – no assertions here.

import { apiRequest, ApiResponse, PageOf } from "@api/common/apiClient";

export type UserStatus = "ACTIVE" | "INACTIVE";
export type UserStatusFilter = "ALL" | UserStatus;

export interface AdminUser {
  id: number;
  username: string;
  fullName: string;
  email: string;
  role: string;
  status: UserStatus;
  /** ISO 8601 UTC timestamp ending in "Z". */
  registeredAt: string;
}

export type UserListQuery = Partial<{
  search: string;
  status: UserStatusFilter;
  page: number;
  size: number;
  sortBy: string;
  sortDir: string;
}>;

class AdminUsersApi {
  private readonly basePath = "/api/admin/users";

  list(token?: string, query?: UserListQuery): Cypress.Chainable<ApiResponse<PageOf<AdminUser>>> {
    return apiRequest<PageOf<AdminUser>>({ method: "GET", url: this.basePath, token, qs: query });
  }

  deactivate(token: string, id: number | string): Cypress.Chainable<ApiResponse<AdminUser>> {
    return apiRequest<AdminUser>({ method: "PATCH", url: `${this.basePath}/${id}/deactivate`, token });
  }

  activate(token: string, id: number | string): Cypress.Chainable<ApiResponse<AdminUser>> {
    return apiRequest<AdminUser>({ method: "PATCH", url: `${this.basePath}/${id}/activate`, token });
  }

  /** Negative test helper: User Management does not expose DELETE /api/admin/users/{id} (SRS 6.6.1). */
  remove(token: string, id: number | string): Cypress.Chainable<ApiResponse<unknown>> {
    return apiRequest<unknown>({ method: "DELETE", url: `${this.basePath}/${id}`, token });
  }

  /** Negative test helper: User Management does not expose PUT /api/admin/users/{id} (SRS 6.6.1). */
  update(token: string, id: number | string, body: Record<string, unknown>): Cypress.Chainable<ApiResponse<unknown>> {
    return apiRequest<unknown>({ method: "PUT", url: `${this.basePath}/${id}`, token, body });
  }
}

export const adminUsersApi = new AdminUsersApi();
