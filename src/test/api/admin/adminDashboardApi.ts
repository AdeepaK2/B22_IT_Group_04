// Area: ADM – Admin Access, Dashboard & Users (owner: Lasitha, 224129G).
// API client for /api/admin/dashboard/summary (SRS 6.2). Sends requests and returns the response – no assertions here.

import { apiRequest, ApiResponse } from "@api/common/apiClient";

export interface DashboardSummary {
  categories: {
    mainCategories: number;
    subCategories: number;
  };
  plants: {
    total: number;
    lowStock: number;
  };
  sales: {
    total: number;
    revenue: number;
  };
  users: {
    total: number;
    active: number;
    inactive: number;
  };
}

class AdminDashboardApi {
  private readonly summaryPath = "/api/admin/dashboard/summary";

  summary(token?: string): Cypress.Chainable<ApiResponse<DashboardSummary>> {
    return apiRequest<DashboardSummary>({ method: "GET", url: this.summaryPath, token });
  }
}

export const adminDashboardApi = new AdminDashboardApi();
