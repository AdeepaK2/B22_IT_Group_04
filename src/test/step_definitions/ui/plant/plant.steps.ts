// Area: PLT – Plant Management (owner: Prakasan.R, 224152U).
// Step definitions for features/ui/plant/plant.feature. Steps call Page Objects and assert here.

import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { plantIdOf } from "../../../support/plant/plantData";
import { confirmDialog } from "../../../ui/common/ConfirmDialog";
import { PlantField, plantFormPage } from "../../../ui/plant/PlantFormPage";
import { plantListPage } from "../../../ui/plant/PlantListPage";

// ---- Given -----------------------------------------------------------------------------------

Given("the admin is on the Plant list page", () => {
  plantListPage.open();
});

Given("the admin is on the Add Plant page", () => {
  plantFormPage.visitAdd();
});

Given("the admin is on the Edit Plant page for {string}", (name: string) => {
  plantIdOf(name).then((id) => plantFormPage.visitEdit(id));
});

// ---- When ------------------------------------------------------------------------------------

When("the admin opens the Plant list page", () => {
  plantListPage.open();
});

When("the admin searches plants for {string}", (text: string) => {
  plantListPage.search(text);
});

When("the admin filters plants by {string}", (option: string) => {
  plantListPage.filterByCategory(option);
});

When(
  "the admin saves a plant named {string} in category {string} with price {string} and quantity {string}",
  (name: string, category: string, price: string, quantity: string) => {
    plantFormPage.setName(name);
    plantFormPage.selectCategory(category);
    plantFormPage.setPrice(price);
    plantFormPage.setQuantity(quantity);
    plantFormPage.save();
  },
);

When("the admin changes the price to {string} and the quantity to {string} and saves", (price: string, quantity: string) => {
  plantFormPage.setPrice(price);
  plantFormPage.setQuantity(quantity);
  plantFormPage.save();
});

When("the admin clicks Delete on plant {string}", (name: string) => {
  plantListPage.clickDelete(name);
});

When("the admin confirms deleting the plant", () => {
  plantListPage.confirmDelete();
});

// ---- Then: plant list ------------------------------------------------------------------------

Then("the plant list should have the columns:", (table: DataTable) => {
  const expected = table.hashes().map((row) => row.column);
  plantListPage.columnHeadings().should(($headings) => {
    const actual = [...$headings].map((heading) => heading.textContent?.trim());
    expect(actual, "column headings").to.deep.equal(expected);
  });
});

Then("the plant list should show {string} with price {string} and quantity {string}", (name: string, price: string, quantity: string) => {
  plantListPage.price(name).should("have.text", price);
  plantListPage.stock(name).should("have.text", quantity);
});

Then("plant {string} should show category {string} under {string}", (name: string, sub: string, main: string) => {
  plantListPage.subCategory(name).should("have.text", sub);
  plantListPage.mainCategory(name).should("have.text", main);
});

Then("plant {string} should be listed", (name: string) => {
  plantListPage.row(name).should("be.visible");
});

Then("plant {string} should not be listed", (name: string) => {
  plantListPage.nameCells().should(($cells) => {
    const names = [...$cells].map((cell) => cell.textContent);
    expect(names, "listed plant names").not.to.include(name);
  });
});

Then("plant {string} should have a yellow {string} badge", (name: string, badge: string) => {
  plantListPage
    .quantityCell(name)
    .find(".badge")
    .should("have.text", badge)
    .and("have.class", "text-bg-warning");
});

Then("plant {string} should not have a {string} badge", (name: string, badge: string) => {
  plantListPage.quantityCell(name).should("not.contain.text", badge);
});

Then("no plant rows should be listed", () => {
  plantListPage.nameCells().should("not.exist");
});

Then("the plant list should say {string}", (message: string) => {
  plantListPage.emptyListMessage().should("be.visible").and("have.text", message);
});

Then("the Plant list page should be open", () => {
  cy.location("pathname").should("eq", plantListPage.path);
});

Then("the plant page message should be {string}", (message: string) => {
  plantListPage.alertMessage().should("be.visible").and("have.text", message);
});

// ---- Then: plant form ------------------------------------------------------------------------

Then("the admin should stay on the Add Plant page", () => {
  cy.location("pathname").should("eq", plantFormPage.addPath);
});

Then("the plant {string} error should read {string}", (field: PlantField, message: string) => {
  plantFormPage.fieldError(field).should("be.visible").and("have.text", message);
});

Then("the Category dropdown should start with {string}", (placeholder: string) => {
  plantFormPage.categoryOptions().first().should("have.text", placeholder);
});

Then("{string} should be selectable under the group {string}", (category: string, group: string) => {
  plantFormPage.categoryGroupOptions(group).contains(category).should("not.be.disabled");
});

Then("{string} should not be a selectable category", (category: string) => {
  plantFormPage.categoryOptions().should(($options) => {
    const labels = [...$options].map((option) => option.textContent);
    expect(labels, "selectable categories").not.to.include(category);
  });
});

// ---- Then: delete confirmation ---------------------------------------------------------------

Then("the delete prompt should ask {string} with {string} and {string} buttons", (question: string, cancel: string, ok: string) => {
  confirmDialog.message().should("have.text", question);
  confirmDialog.cancelButton().should("have.text", cancel);
  confirmDialog.okButton().should("have.text", ok);
});
