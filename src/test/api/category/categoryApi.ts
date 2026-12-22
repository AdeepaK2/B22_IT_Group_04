// Area: CAT – Category Management (owner: Adeepa, 224110P).
// API client for /api/admin/categories (SRS 6.3). Sends requests and returns the response – no assertions here.

import { apiHeaders, apiRequest, ApiBody, ApiResponse, PageOf } from "@api/common/apiClient";

export interface Category {
  id: number;
  name: string;
  parentId: number | null;
  parentName: string | null;
}

export interface CategoryRequest {
  name: string;
  parentId: number | null;
}

export interface CategoryWrite {
  id?: number;
  body: CategoryRequest;
}

export interface CategoryPair {
  headers: Record<string, string>;
  writes: [CategoryWrite, CategoryWrite];
}

export type CategoryResult = { status: number; contentType: string | null; body: ApiBody<Category> };
export type CategoryResults = [CategoryResult, CategoryResult];

export const CATEGORY_PATH = "/api/admin/categories";

export type CategoryListQuery = Partial<{
  search: string;
  parentId: number;
  page: number;
  size: number;
  sortBy: string;
  sortDir: string;
}>;

class CategoryApi {
  private readonly basePath = CATEGORY_PATH;

  writeTogether(token: string, first: CategoryWrite, second: CategoryWrite): Cypress.Chainable<CategoryResults> {
    const pair: CategoryPair = {
      headers: apiHeaders({ token, body: first.body }),
      writes: [first, second],
    };
    return cy.task<CategoryResults>("category:writeTogether", pair, { log: false });
  }

  create(token: string, body: CategoryRequest): Cypress.Chainable<ApiResponse<Category>> {
    return apiRequest<Category>({ method: "POST", url: this.basePath, token, body });
  }

  getById(token: string, id: number | string): Cypress.Chainable<ApiResponse<Category>> {
    return apiRequest<Category>({ method: "GET", url: `${this.basePath}/${id}`, token });
  }

  update(token: string, id: number, body: CategoryRequest): Cypress.Chainable<ApiResponse<Category>> {
    return apiRequest<Category>({ method: "PUT", url: `${this.basePath}/${id}`, token, body });
  }

  remove(token: string, id: number): Cypress.Chainable<ApiResponse<never>> {
    return apiRequest<never>({ method: "DELETE", url: `${this.basePath}/${id}`, token });
  }

  list(token: string, query: CategoryListQuery = {}): Cypress.Chainable<ApiResponse<PageOf<Category>>> {
    return apiRequest<PageOf<Category>>({ method: "GET", url: this.basePath, token, qs: query });
  }

  /** Main categories for the Parent Category dropdown; excludeId leaves out the category being edited. */
  mainCategories(token: string, excludeId?: number): Cypress.Chainable<ApiResponse<Category[]>> {
    const qs = excludeId === undefined ? undefined : { excludeId };
    return apiRequest<Category[]>({ method: "GET", url: `${this.basePath}/main`, token, qs });
  }
}

/** One shared instance – no need to create the client again in every step. */
export const categoryApi = new CategoryApi();
