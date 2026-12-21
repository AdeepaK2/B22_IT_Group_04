// Area: CAT – Category Management (owner: Adeepa, 224110P).
// Step definitions for features/ui/category/category.feature (TC_UI_CAT_001 – 015).
// Steps call Page Objects for actions and assert here on what the user sees.

import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { categoryIdOf } from "../../../support/category/categoryData";
import { plantIdOf } from "../../../support/plant/plantData";
import { categoryFormPage } from "../../../ui/category/CategoryFormPage";
import { categoryListPage } from "../../../ui/category/CategoryListPage";
import { plantDetailsPage } from "../../../ui/catalog/PlantDetailsPage";
import { confirmDialog } from "../../../ui/common/ConfirmDialog";

// ---- Given -----------------------------------------------------------------------------------

Given("the admin is on the Add Category page", () => {
  categoryFormPage.visitAdd();
});

Given("the admin is on the Edit Category page for {string}", (category: string) => {
  categoryIdOf(category).then((id) => categoryFormPage.visitEdit(id));
});

Given("the admin is on the Category list page", () => {
  categoryListPage.visit();
});

// ---- When ------------------------------------------------------------------------------------

When("the admin saves a category named {string} with parent {string}", (name: string, parent: string) => {
  categoryFormPage.enterName(name);
  categoryFormPage.selectParent(parent);
  categoryFormPage.save();
});

When("the admin views the Parent Category options", () => {
  categoryFormPage.openParentDropdown();
});

When("the admin changes the parent to {string} and saves", (parent: string) => {
  categoryFormPage.selectParent(parent);
  categoryFormPage.save();
});

When("the admin renames the category to {string} and saves", (newName: string) => {
  categoryFormPage.enterName(newName);
  categoryFormPage.save();
});

When("the admin opens the Edit Category page for category ID {string}", (id: string) => {
  categoryFormPage.openEditUrl(id);
});

When("the admin searches categories for {string}", (text: string) => {
  categoryListPage.search(text);
});

When("the admin deletes category {string} and confirms the prompt", (category: string) => {
  categoryListPage.deleteCategory(category);
});

When("a guest opens the Plant Details page for {string}", (plant: string) => {
  plantIdOf(plant).then((plantId) => {
    // A guest is a browser with no stored login at all.
    cy.clearAllLocalStorage();
    cy.clearAllSessionStorage();
    cy.clearAllCookies();
    plantDetailsPage.visit(plantId);
  });
});

// ---- Then: navigation and messages ----------------------------------------------------------

Then("the admin should be on the Category list page", () => {
  cy.location("pathname").should("eq", categoryListPage.path);
});

Then("the admin should remain on the Add Category page", () => {
  cy.location("pathname").should("eq", categoryFormPage.addPath);
});

Then("the admin should remain on the Edit Category page for {string}", (category: string) => {
  categoryIdOf(category).then((id) => {
    cy.location("pathname").should("eq", categoryFormPage.editPath(id));
  });
});

Then("the message {string} should be displayed", (message: string) => {
  categoryListPage.alertMessage().should("be.visible").and("have.text", message);
});

Then("the category name error should read {string}", (message: string) => {
  categoryFormPage.nameError().should("be.visible").and("have.text", message);
});

Then("the parent category error should read {string}", (message: string) => {
  categoryFormPage.parentError().should("be.visible").and("have.text", message);
});

// ---- Then: category list ---------------------------------------------------------------------

Then("category {string} should be listed", (category: string) => {
  categoryListPage.rowsNamed(category).should("have.length", 1);
});

Then("category {string} should be listed with parent {string}", (category: string, parent: string) => {
  categoryListPage.rowsNamedWithParent(category, parent).should("have.length", 1);
});

Then("category {string} should not be listed", (category: string) => {
  categoryListPage.rowsNamed(category).should("have.length", 0);
});

Then("no category rows should be listed", () => {
  categoryListPage.categoryNameCells().should("not.exist");
});

Then("the empty list message {string} should be displayed", (message: string) => {
  categoryListPage.emptyListMessage().should("be.visible").and("have.text", message);
});

// ---- Then: delete confirmation ---------------------------------------------------------------

Then("the confirmation prompt should have asked {string}", (question: string) => {
  confirmDialog.message().should("have.text", question);
});

Then("the confirmation prompt should have offered {string} and {string}", (cancelText: string, okText: string) => {
  confirmDialog.cancelButton().should("have.text", cancelText);
  confirmDialog.okButton().should("have.text", okText);
});

// ---- Then: Parent Category dropdown ----------------------------------------------------------

Then("the Parent Category options should be, in order:", (table: DataTable) => {
  const expectedOptions = table.hashes().map((row) => row.option);
  categoryFormPage.parentOptions().should(($options) => {
    const labels = [...$options].map((option) => option.textContent);
    expect(labels, "Parent Category options").to.deep.equal(expectedOptions);
  });
});

Then("{string} should not be a Parent Category option", (category: string) => {
  categoryFormPage.parentOptions().should(($options) => {
    const labels = [...$options].map((option) => option.textContent);
    expect(labels, "Parent Category options").not.to.include(category);
  });
});

// ---- Then: Edit page for a missing category --------------------------------------------------

Then("the not-found message {string} should be displayed", (message: string) => {
  categoryFormPage.notFoundMessage().should("be.visible").and("have.text", message);
});

Then("a button {string} leading back to the category list should be displayed", (label: string) => {
  categoryFormPage
    .backButton()
    .should("be.visible")
    .and("have.text", label)
    .and("have.attr", "href", categoryListPage.path);
});

Then("the category form should not be displayed", () => {
  categoryFormPage.form().should("not.be.visible");
});

// ---- Then: Client App (guest) ----------------------------------------------------------------

Then("the Plant Details page should show category {string}", (categoryPath: string) => {
  plantDetailsPage.category().should("be.visible").and("have.text", categoryPath);
});
