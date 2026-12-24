// Area: SHARED (all modules). Alias names for IDs created during a scenario, so feature files
// use names ("Indoor") and step definitions read the real generated ID – IDs are never hard-coded.

const safe = (name: string): string => name.trim().replace(/[^A-Za-z0-9]+/g, "_");

export const RESPONSE_ALIAS = "response";

export const categoryIdAlias = (name: string): string => `categoryId_${safe(name)}`;
export const plantIdAlias = (name: string): string => `plantId_${safe(name)}`;
/** A sale created in the scenario, by its reference in the feature file (e.g. "Snake Plant", "S1", "#3"). */
export const saleAlias = (ref: string): string => `sale_${safe(ref)}`;

export function lastResponse<T>(): Cypress.Chainable<Cypress.Response<T>> {
  return cy.get<Cypress.Response<T>>(`@${RESPONSE_ALIAS}`);
}
