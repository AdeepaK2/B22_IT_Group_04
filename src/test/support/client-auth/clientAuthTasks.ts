// Area: REG – Client Registration & Login (owner: Dinusha, 225034T).
// Node-side Cypress task, registered in cypress.config.ts. This file runs in Node, NOT in the browser.
//
//   clientAuth:deleteUsers – The app has no delete-user API, so registration tests remove only the
//                            specific Client accounts they create (never touching admin/user or other
//                            modules' accounts) to keep every scenario isolated and repeatable.

import mysql, { ResultSetHeader } from "mysql2/promise";

export interface DeleteUsersRequest {
  usernames: string[];
  emails: string[];
}

function dbSettings(): mysql.ConnectionOptions {
  const user = process.env.DB_USERNAME;
  if (!user) {
    throw new Error("DB_USERNAME is not set: copy .env.example to .env (or set it on Jenkins) – see README");
  }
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

async function deleteTestClientUsers({ usernames, emails }: DeleteUsersRequest): Promise<number> {
  const cleanUsernames = [...new Set(usernames.map((u) => u.trim().toLowerCase()).filter(Boolean))]
    .filter((u) => u !== "admin" && u !== "user");
  const cleanEmails = [...new Set(emails.map((e) => e.trim().toLowerCase()).filter(Boolean))]
    .filter((e) => e !== "admin@qatraining.local" && e !== "user@qatraining.local");

  if (cleanUsernames.length === 0 && cleanEmails.length === 0) {
    return 0;
  }

  const clauses: string[] = [];
  const params: string[] = [];
  if (cleanUsernames.length > 0) {
    clauses.push(`LOWER(username) IN (${cleanUsernames.map(() => "?").join(", ")})`);
    params.push(...cleanUsernames);
  }
  if (cleanEmails.length > 0) {
    clauses.push(`LOWER(email) IN (${cleanEmails.map(() => "?").join(", ")})`);
    params.push(...cleanEmails);
  }

  const connection = await mysql.createConnection(dbSettings());
  try {
    const [result] = await connection.execute<ResultSetHeader>(
      `DELETE FROM users WHERE role = 'CLIENT' AND LOWER(username) NOT IN ('admin', 'user') AND (${clauses.join(" OR ")})`,
      params,
    );
    return result.affectedRows;
  } finally {
    await connection.end();
  }
}

export function registerClientAuthTasks(on: Cypress.PluginEvents): void {
  on("task", {
    "clientAuth:deleteUsers": (request: DeleteUsersRequest) => deleteTestClientUsers(request),
  });
}
