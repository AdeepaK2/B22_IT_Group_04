// Area: SHARED (all modules). Settings of the test database for Node tasks, written once.
// This file runs in Node, NOT in the browser. Values come from the environment (.env locally, credentials
// on Jenkins): DB_USERNAME, DB_PASSWORD and optionally DB_HOST (localhost), DB_PORT (3306), DB_NAME (qa_training_app).

import type { ConnectionOptions } from "mysql2/promise";

export function dbSettings(): ConnectionOptions {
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
