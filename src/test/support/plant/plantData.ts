// Area: PLT – Plant Management (owner: Renulucshmi).
// Minimal helpers added by 224110P (Category) for "plant X belongs to category Y" and for clean-up.
// Extend THIS file – do not create another plant data helper.

import { MAX_PAGE_SIZE } from "../../api/common/apiClient";
import { plantApi, PlantRequest } from "../../api/plant/plantApi";
import { plantIdAlias } from "../common/aliases";
import { recordCreated } from "../common/createdRecords";

const PLANT_PAYLOAD = "payloads/plant/plant.json";

/** Creates a plant in the given sub-category and remembers its ID under the plant's name. */
export function createPlant(token: string, name: string, categoryId: number): void {
  cy.fixture<PlantRequest>(PLANT_PAYLOAD)
    .then((template) => plantApi.create(token, { ...template, name, categoryId }))
    .then((response) => {
      if (response.status !== 201 || !response.body.data) {
        throw new Error(
          `Precondition failed: could not create plant "${name}": HTTP ${response.status} – ${JSON.stringify(response.body)}`,
        );
      }
      recordCreated("plants", response.body.data.id);
      cy.wrap(response.body.data.id, { log: false }).as(plantIdAlias(name));
    });
}

/** The real ID of a plant created earlier in this scenario. */
export function plantIdOf(name: string): Cypress.Chainable<number> {
  return cy.get<number>(`@${plantIdAlias(name)}`);
}

/** Deletes every plant (used to reach a known state before and after a scenario). */
export function deleteAllPlants(token: string): void {
  plantApi.list(token, { size: MAX_PAGE_SIZE }).then((response) => {
    if (response.status !== 200 || !response.body.data) {
      throw new Error(`Clean-up failed: could not list plants: HTTP ${response.status}`);
    }
    const plants = response.body.data.content;
    if (plants.length === 0) {
      return;
    }
    plants.forEach((plant) => {
      plantApi.remove(token, plant.id).then((deleted) => {
        if (deleted.status !== 200) {
          throw new Error(
            `Clean-up failed: could not delete plant "${plant.name}" (id ${plant.id}): ` +
              `HTTP ${deleted.status} – ${deleted.body.message}`,
          );
        }
      });
    });
    deleteAllPlants(token);
  });
}
