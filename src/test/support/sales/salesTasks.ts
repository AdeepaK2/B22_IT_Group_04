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
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { apiHeaders } from "@api/common/apiClient";
import type { SaleRequest } from "@api/sales/salesApi";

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
  // Spring's explicit URL takes precedence over local defaults, including in CI.
  const jdbc = process.env.SPRING_DATASOURCE_URL;
  const source = jdbc ? new URL(jdbc.replace(/^jdbc:/, "")) : undefined;
  if (source && (source.protocol !== "mysql:" || !source.hostname || !/^\/[^/]+$/.test(source.pathname))) {
    throw new Error("Expected a MySQL SPRING_DATASOURCE_URL with a database name");
  }
  return {
    host: source ? source.hostname : process.env.DB_HOST || "localhost",
    port: Number((source ? source.port : process.env.DB_PORT) || 3306),
    database: source ? source.pathname.slice(1) : process.env.DB_NAME || "qa_training_app",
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

/** Use independent sockets. Hold the last byte of each POST until both partial bodies have been written. */
async function sendTogether(baseUrl: string, requests: TogetherRequest[], timeout: number): Promise<TogetherResponse[]> {
  if (requests.length !== 2) throw new Error("Expected an Admin sale and a Client purchase");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  const ready: Array<() => void> = [];
  const send = (request: TogetherRequest) => new Promise<TogetherResponse>((resolve, reject) => {
    const url = new URL(request.url, baseUrl);
    const post = url.protocol === "https:" ? httpsRequest : httpRequest;
    const body = Buffer.from(JSON.stringify(request.body));
    const outgoing = post(url, {
      method: request.method,
      agent: false,
      headers: { ...apiHeaders(request), "Content-Length": body.length },
      signal: controller.signal,
    }, (response) => {
      let text = "";
      response.setEncoding("utf8");
      response.on("error", reject);
      response.on("data", (chunk) => { text += chunk; });
      response.on("end", () => resolve({
        name: request.name,
        status: response.statusCode!,
        contentType: response.headers["content-type"] ?? null,
        body: parseBody(text),
      }));
    });
    outgoing.on("error", reject);
    outgoing.write(body.subarray(0, -1), (error) => {
      if (error) return reject(error);
      ready.push(() => outgoing.end(body.subarray(-1)));
      if (ready.length === requests.length) ready.forEach((finish) => finish());
    });
  });
  try {
    return await Promise.all(requests.map(send));
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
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
      return sendTogether(config.baseUrl, requests, config.responseTimeout);
    },
  });
}
