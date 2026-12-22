# Area: CAT – Category Management (owner: Adeepa, 224110P) – SRS 6.3
# UI test cases TC_UI_CAT_001 – TC_UI_CAT_015 (ITQA.xlsx, sheet "Adeepa-UI").
# Every scenario starts with no categories or plants (see support/category/hooks.ts).

Feature: Category Management in the Admin App
  As an Admin, I add, edit, search and delete plant categories in the Admin App,
  so that plants are organised into main categories and sub-categories.

  Background:
    Given the admin is logged in to the Admin App

  @category @TC_UI_CAT_001
  Scenario: Admin can create a main category when a valid category name is entered and no parent category is selected
    Given the admin is on the Add Category page
    When the admin saves a category named "Garden" with parent "None (main category)"
    Then the admin should be on the Category list page
    And the message "Category created successfully" should be displayed
    And category "Garden" should be listed with parent "—"

  @category @TC_UI_CAT_002
  Scenario: Admin can create a sub-category when a valid category name is entered and a main category is selected as the parent
    Given the following categories exist:
      | name    | parent |
      | Outdoor |        |
    And the admin is on the Add Category page
    When the admin saves a category named "Palms" with parent "Outdoor"
    Then the admin should be on the Category list page
    And the message "Category created successfully" should be displayed
    And category "Palms" should be listed with parent "Outdoor"

  @category @TC_UI_CAT_003
  Scenario: Admin cannot create a category when the Category Name field is left empty
    Given the admin is on the Add Category page
    When the admin saves a category named "" with parent "None (main category)"
    Then the admin should remain on the Add Category page
    And the category name error should read "Category name is required"

  @category @TC_UI_CAT_004
  Scenario: Admin can create a main category when the category name has exactly 3 characters
    Given the admin is on the Add Category page
    When the admin saves a category named "Fig" with parent "None (main category)"
    Then the admin should be on the Category list page
    And the message "Category created successfully" should be displayed
    And category "Fig" should be listed with parent "—"

  @category @TC_UI_CAT_005
  Scenario: Admin can create a main category when the category name has exactly 10 characters
    Given the admin is on the Add Category page
    When the admin saves a category named "Herbaceous" with parent "None (main category)"
    Then the admin should be on the Category list page
    And the message "Category created successfully" should be displayed
    And category "Herbaceous" should be listed with parent "—"

  @category @TC_UI_CAT_006
  Scenario: Admin can create a sub-category when the same name already exists under a different parent category
    Given the following categories exist:
      | name    | parent |
      | Indoor  |        |
      | Outdoor |        |
      | Cactus  | Indoor |
    And the admin is on the Add Category page
    When the admin saves a category named "Cactus" with parent "Outdoor"
    Then the admin should be on the Category list page
    And the message "Category created successfully" should be displayed
    And category "Cactus" should be listed with parent "Indoor"
    And category "Cactus" should be listed with parent "Outdoor"

  @category @TC_UI_CAT_007
  Scenario: Admin sees only main categories in the Parent Category dropdown when opening the Add Category page
    Given the following categories exist:
      | name    | parent |
      | Indoor  |        |
      | Outdoor |        |
      | Cactus  | Indoor |
    And the admin is on the Add Category page
    When the admin views the Parent Category options
    Then the Parent Category options should be, in order:
      | option               |
      | None (main category) |
      | Indoor               |
      | Outdoor              |
    And "Cactus" should not be a Parent Category option

  @category @TC_UI_CAT_008
  Scenario: Admin does not see the category being edited in the Parent Category dropdown when opening the Edit Category page
    Given the following categories exist:
      | name    | parent |
      | Indoor  |        |
      | Outdoor |        |
    And the admin is on the Edit Category page for "Outdoor"
    When the admin views the Parent Category options
    Then the Parent Category options should be, in order:
      | option               |
      | None (main category) |
      | Indoor               |
    And "Outdoor" should not be a Parent Category option

  @category @TC_UI_CAT_009
  Scenario: Admin cannot change a sub-category into a main category when the sub-category has plants
    Given the following categories exist:
      | name   | parent |
      | Indoor |        |
      | Cactus | Indoor |
    And plant "Aloe Vera" belongs to category "Cactus"
    And the admin is on the Edit Category page for "Cactus"
    When the admin changes the parent to "None (main category)" and saves
    Then the admin should remain on the Edit Category page for "Cactus"
    And the parent category error should read "A category with plants must stay a sub-category"

  @category @TC_UI_CAT_010
  Scenario: Admin sees "Category not found" when opening the Edit Category page with a category ID that does not exist
    When the admin opens the Edit Category page for category ID "99999"
    Then the not-found message "Category not found" should be displayed
    And a button "Back to Categories" leading back to the category list should be displayed
    And the category form should not be displayed

  @category @TC_UI_CAT_011
  Scenario: Admin can find categories when searching by part of the name in a different letter case
    Given the following categories exist:
      | name    | parent |
      | Indoor  |        |
      | Outdoor |        |
      | Cactus  | Indoor |
    And the admin is on the Category list page
    When the admin searches categories for "DOOR"
    Then category "Indoor" should be listed
    And category "Outdoor" should be listed
    And category "Cactus" should not be listed

  @category @TC_UI_CAT_012
  Scenario: Admin sees "No category found" when the search text matches no category name
    Given the following categories exist:
      | name   | parent |
      | Indoor |        |
    And the admin is on the Category list page
    When the admin searches categories for "Orchid"
    Then no category rows should be listed
    And the empty list message "No category found" should be displayed

  @category @TC_UI_CAT_013
  Scenario: Admin can delete a category when it has no sub-categories and no plants and the deletion is confirmed
    Given the following categories exist:
      | name   | parent |
      | Indoor |        |
      | Mosses | Indoor |
    And the admin is on the Category list page
    When the admin deletes category "Mosses" and confirms the prompt
    Then the confirmation prompt should have asked 'Are you sure you want to delete the category "Mosses"?'
    And the confirmation prompt should have offered "Cancel" and "Delete"
    And the message "Category deleted successfully" should be displayed
    And category "Mosses" should not be listed

  @category @TC_UI_CAT_014
  Scenario: Admin cannot delete a main category when it has one sub-category
    Given the following categories exist:
      | name    | parent  |
      | Outdoor |         |
      | Palms   | Outdoor |
    And the admin is on the Category list page
    When the admin deletes category "Outdoor" and confirms the prompt
    Then the confirmation prompt should have asked 'Are you sure you want to delete the category "Outdoor"?'
    And the confirmation prompt should have offered "Cancel" and "Delete"
    And the message "Category cannot be deleted because it has 1 sub-category." should be displayed
    And category "Outdoor" should be listed

  @category @TC_UI_CAT_015
  Scenario: Guest sees the new sub-category name on the Client Plant Details page when Admin renames the plant's sub-category
    Given the following categories exist:
      | name   | parent |
      | Indoor |        |
      | Cactus | Indoor |
    And plant "Aloe Vera" belongs to category "Cactus"
    And the admin is on the Edit Category page for "Cactus"
    When the admin renames the category to "Succulent" and saves
    Then the admin should be on the Category list page
    And the message "Category updated successfully" should be displayed
    When a guest opens the Plant Details page for "Aloe Vera"
    Then the Plant Details page should show category "Indoor > Succulent"
