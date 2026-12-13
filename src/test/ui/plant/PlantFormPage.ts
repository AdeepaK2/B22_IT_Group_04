// Area: PLT – Plant Management (owner: Prakasan.R, 224152U).
// Minimal Page Object added by 224065F (Sales) for TC_UI_SALES_008 (set a plant's stock to 0 on the Plants page).
// Extend THIS class (name, category, price, errors …) – do not create another Add/Edit Plant page object.

class PlantFormPage {
  private readonly quantityInput = '[data-testid="plant-quantity"]';
  private readonly saveButton = '[data-testid="plant-save"]';

  /** The form is shown once the plant has loaded, so typing waits for it. */
  setQuantity(quantity: string): void {
    cy.get(this.quantityInput).clear().type(quantity);
  }

  save(): void {
    cy.get(this.saveButton).click();
  }
}

export const plantFormPage = new PlantFormPage();
