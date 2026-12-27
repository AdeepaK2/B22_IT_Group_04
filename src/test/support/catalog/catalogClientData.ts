// Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
// A reusable second Client account supports ownership-isolation cases. Test purchases are removed
// by the @catalog cleanup; the account is registered once and reused on later runs.

import { clientAuthApi } from "@api/client-auth/clientAuthApi";
import { LoginData } from "@api/admin/adminAuthApi";
import { ApiResponse } from "@api/common/apiClient";
import { plantIdOf } from "@support/plant/plantData";
import { makePurchase } from "@api/catalog/catalogApi";

const USERNAME = `catalog_b_${Date.now()}`;
function registerIfMissing(password: string): Cypress.Chainable<LoginData> {
  return clientAuthApi.login(USERNAME, password).then((login) => {
    if (login.status === 200 && login.body.data) return cy.wrap(login.body.data, { log: false });
    if (login.status !== 401 && login.status !== 404) {
      throw new Error(`Could not check secondary Client account: HTTP ${login.status} – ${login.body.message}`);
    }
    return clientAuthApi
      .register({
        fullName: "Catalog Test Client B",
        email: `${USERNAME}@qatraining.local`,
        username: USERNAME,
        password,
        confirmPassword: password,
      })
      .then((created: ApiResponse<unknown>) => {
        if (created.status !== 201) {
          throw new Error(`Could not register secondary Client account: HTTP ${created.status} – ${created.body.message}`);
        }
        return clientAuthApi.login(USERNAME, password).then((response) => {
          if (response.status !== 200 || !response.body.data) {
            throw new Error(`Could not log in as secondary Client: HTTP ${response.status} – ${response.body.message}`);
          }
          return cy.wrap(response.body.data, { log: false });
        });
      });
  });
}

/** Makes a scenario-owned purchase as the separate catalog test Client. */
export function createSecondaryClientPurchase(plantName: string, quantity: number): Cypress.Chainable<number> {
  return cy.env(["catalogClientPass"]).then(({ catalogClientPass }) => {
    return registerIfMissing(catalogClientPass).then((login) => {
      return plantIdOf(plantName).then((plantId) =>
        makePurchase(login.token, plantId, quantity).then((response) => {
          if (response.status !== 201) {
            throw new Error(`Could not create secondary Client purchase: HTTP ${response.status} – ${response.body.message}`);
          }
          if (!response.body.data) throw new Error("Secondary Client purchase returned no purchase data");
          return response.body.data.id;
        }),
      );
    });
  });
}
