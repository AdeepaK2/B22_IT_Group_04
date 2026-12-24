// Area: SHARED (all modules). The single "request specification" for every API client:
// base URL, Authorization header and JSON content type are set here once, never in a test.
// API clients only send requests and return the response; step definitions do the asserting.

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** Every QA Training App API answers with this envelope (SRS 4.5). */
export interface ApiBody<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, string>;
}

/** Paged list payload returned by the list endpoints (SRS 4.8). */
export interface PageOf<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export type ApiResponse<T = unknown> = Cypress.Response<ApiBody<T>>;

/** Largest page the list endpoints accept ("Records per page (1-100)"). */
export const MAX_PAGE_SIZE = 100;

export interface ApiRequestOptions {
  method: HttpMethod;
  /** Path relative to baseUrl (cypress.config.ts), e.g. "/api/admin/categories". */
  url: string;
  token?: string;
  body?: Cypress.RequestBody;
  qs?: Record<string, string | number | boolean>;
  /** Extra headers, e.g. WEB_PAGE_HEADERS for a request the web pages send (added by 224065F, Sales). */
  headers?: Record<string, string>;
}

/** Header the Admin/Client web pages add to every API call (ui/common/js/api.js). */
export const WEB_PAGE_HEADERS: Readonly<Record<string, string>> = { "X-Requested-With": "XMLHttpRequest" };

export function apiHeaders(options: Pick<ApiRequestOptions, "token" | "body" | "headers">): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/json", ...options.headers };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  return headers;
}

/**
 * Media type of a response's Content-Type header, without parameters such as "; charset=UTF-8"
 * (e.g. "application/json"). Empty string when the header is missing. Parsing only – steps assert.
 */
export function mediaType(contentType: string | string[] | null | undefined): string {
  const header = Array.isArray(contentType) ? contentType[0] : contentType;
  return (header ?? "").split(";")[0].trim().toLowerCase();
}

export function apiRequest<T = unknown>(options: ApiRequestOptions): Cypress.Chainable<ApiResponse<T>> {
  // Cypress's default request log includes passwords and bearer tokens in Allure.
  // Keep the route and status for diagnostics without serializing headers or bodies.
  const route = `${options.method} ${options.url}`;
  return cy.request<ApiBody<T>>({
    log: false,
    method: options.method,
    url: options.url,
    headers: apiHeaders(options),
    body: options.body,
    qs: options.qs,
    // Negative tests expect 4xx codes: the step definition decides what is a failure.
    failOnStatusCode: false,
  }).then((response) => {
    Cypress.log({ name: "request", message: `${route} → ${response.status}` });
    return response;
  });
}
