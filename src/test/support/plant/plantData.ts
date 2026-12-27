// Area: PLT – Plant Management (owner: Prakasan.R, 224152U).
// Minimal helpers added by 224110P (Category) for "plant X belongs to category Y" and for clean-up.
// Price/stock overrides, stockOf() and setPlantStock() added by 224065F (Sales).
// Extend THIS file – do not create another plant data helper.

import { MAX_PAGE_SIZE, mediaType } from "@api/common/apiClient";
import { plantApi, PlantRequest } from "@api/plant/plantApi";
import { plantIdAlias } from "@support/common/aliases";
import { recordCreated } from "@support/common/createdRecords";

/** JSON template for plant requests; the single place this path is written. */
export const PLANT_PAYLOAD = "payloads/plant/plant.json";

/** Values that replace the template's price / quantity, e.g. { price: 7.25, quantity: 5 }. */
export type PlantOverrides = Partial<Pick<PlantRequest, "price" | "quantity">>;

/** Creates a plant in the given sub-category and remembers its ID under the plant's name. */
export function createPlant(token: string, name: string, categoryId: number, overrides: PlantOverrides = {}): void {
  cy.fixture<PlantRequest>(PLANT_PAYLOAD)
    .then((template) => plantApi.create(token, { ...template, ...overrides, name, categoryId }))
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

/** Reads the stock of a plant created earlier in the scenario. */
export function stockOf(token: string, plant: string): Cypress.Chainable<number> {
  return plantIdOf(plant)
    .then((id) => plantApi.getById(token, id))
    .then((response) => {
      const type = mediaType(response.headers["content-type"]);
      const quantity = response.body?.data?.quantity;
      if (response.status !== 200 || type !== "application/json" || response.body?.success !== true || typeof quantity !== "number") {
        throw new Error(`Could not read stock of plant "${plant}": HTTP ${response.status}, ${type}, expected a successful response with numeric quantity`);
      }
      return quantity;
    });
}

/** Sets the stock of a plant created earlier in this scenario, keeping its other values (a precondition). */
export function setPlantStock(token: string, name: string, quantity: number): void {
  plantIdOf(name).then((id) => {
    plantApi.getById(token, id).then((found) => {
      const plant = found.body.data;
      if (found.status !== 200 || !plant) {
        throw new Error(`Precondition failed: could not read plant "${name}": HTTP ${found.status}`);
      }
      const body: PlantRequest = { name: plant.name, categoryId: plant.categoryId, price: plant.price, quantity };
      plantApi.update(token, id, body).then((updated) => {
        if (updated.status !== 200) {
          throw new Error(
            `Precondition failed: could not set the stock of plant "${name}" to ${quantity}: ` +
              `HTTP ${updated.status} – ${JSON.stringify(updated.body)}`,
          );
        }
      });
    });
  });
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
