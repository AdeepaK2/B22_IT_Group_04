// Area: SAL – Sales Management (owner: Nethmal, 224065F).
// Node-side Cypress tasks, registered in cypress.config.ts. This file runs in Node, NOT in the browser.
//
//   sales:setSoldAt    – The API stamps every new sale with the current time, so the dated fixtures of
//                        TC_API_SALES_002/004 and TC_UI_SALES_001/006 move sales.sold_at in the test database.
//   sales:sendTogether – cy.request sends one request at a time; TC_API_SALES_012 needs an Admin sale and a
//                        Client purchase released at the same moment, so they are sent from Node.
//
// Database settings come from the environment (.env locally, credentials on Jenkins):
// DB_USERNAME, DB_PASSWORD and optionally DB_HOST (localhost), DB_PORT (3306), DB_NAME (qa_training_app).

import mysql, { ResultSetHeader } from "mysql2/promise";
import { apiHeaders } from "../../api/common/apiClient";
import type { SaleRequest } from "../../api/sales/salesApi";

export interface SoldAtUpdate {
  saleId: number;
  /** UTC instant, e.g. "2026-11-26T08:12:00Z". */
  soldAt: string;
}

export interface TogetherRequest {
  /** Label returned with the response, e.g. "admin" or "client". */
  name: string;
  method: "POST";
  /** Path relative to baseUrl, e.g. "/api/admin/sales". */
  url: string;
  token?: string;
  body: SaleRequest;
}

export interface TogetherResponse {
  name: string;
  status: number;
  contentType: string | null;
  body: { success?: boolean; message?: string; data?: unknown; errors?: Record<string, string> };
}

function dbSettings(): mysql.ConnectionOptions {
  const user = process.env.DB_USERNAME;
  if (!user) {
    throw new Error("DB_USERNAME is not set: copy .env.example to .env (or set it on Jenkins) – see README");
  }
  return {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME || "qa_training_app",
    user,
    password: process.env.DB_PASSWORD ?? "",
  };
}

/** "2026-11-26T08:12:00Z" -> "2026-11-26 08:12:00.000000" (the column stores UTC, see application.yml). */
function toUtcDatetime(instant: string): string {
  const date = new Date(instant);
  if (Number.isNaN(date.getTime()) || !instant.endsWith("Z")) {
    throw new Error(`soldAt must be a UTC instant ending in Z, got "${instant}"`);
  }
  return `${date.toISOString().slice(0, 23).replace("T", " ")}000`;
}

async function setSoldAt({ saleId, soldAt }: SoldAtUpdate): Promise<number> {
  const soldAtUtc = toUtcDatetime(soldAt);
  const connection = await mysql.createConnection(dbSettings());
  try {
    const [result] = await connection.execute<ResultSetHeader>("UPDATE sales SET sold_at = ? WHERE id = ?", [
      soldAtUtc,
      saleId,
    ]);
    return result.affectedRows;
  } finally {
    await connection.end();
  }
}

async function send(baseUrl: string, request: TogetherRequest, timeout: number): Promise<TogetherResponse> {
  const response = await fetch(new URL(request.url, baseUrl), {
    method: request.method,
    headers: apiHeaders(request),
    body: JSON.stringify(request.body),
    signal: AbortSignal.timeout(timeout),
  });
  const text = await response.text();
  return {
    name: request.name,
    status: response.status,
    contentType: response.headers.get("content-type"),
    body: parseBody(text),
  };
}

/** The JSON envelope, or the raw text as the message when the server did not answer with JSON. */
function parseBody(text: string): TogetherResponse["body"] {
  if (!text) {
    return {};
  }
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

export function registerSalesTasks(on: Cypress.PluginEvents, config: Cypress.PluginConfigOptions): void {
  on("task", {
    "sales:setSoldAt": (update: SoldAtUpdate) => setSoldAt(update),
    "sales:sendTogether": (requests: TogetherRequest[]) => {
      if (!config.baseUrl) {
        throw new Error("baseUrl is not set in cypress.config.ts");
      }
      const baseUrl = config.baseUrl;
      return Promise.all(requests.map((request) => send(baseUrl, request, config.responseTimeout)));
    },
  });
}
