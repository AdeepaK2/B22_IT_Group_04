# Area: PLT – Plant Management (owner: Prakasan.R, 224152U) – SRS 6.4
# UI test cases TC_UI_PLANTMGMT_001 – 015 (ITQA.xlsx, sheet "Renulucshmi-UI").
# Every scenario starts with no categories, plants or sales (see support/plant/hooks.ts).

Feature: Plant Management in the Admin App
  As an Admin, I view, search, add, edit and delete plants in the Admin App,
  so that the store catalog is correct.

  Background:
    Given the admin is logged in to the Admin App
    And the following categories exist:
      | name    | parent  |
      | Indoor  |         |
      | Cactus  | Indoor  |
      | Ferns   | Indoor  |
      | Outdoor |         |
      | Palms   | Outdoor |

  @plant @TC_UI_PLANTMGMT_001
  Scenario: Admin can view the plant list with required columns and two-decimal prices
    Given the following plants exist:
      | name       | category | price   | quantity |
      | Aloe Vera  | Cactus   | 12.50   | 4        |
      | Rose Plant | Palms    | 1250.00 | 10       |
    When the admin opens the Plant list page
    Then the plant list should have the columns:
      | column   |
      | Name     |
      | Category |
      | Price    |
      | Quantity |
      | Actions  |
    And the plant list should show "Aloe Vera" with price "12.50" and quantity "4"
    And the plant list should show "Rose Plant" with price "1,250.00" and quantity "10"
    And plant "Aloe Vera" should show category "Cactus" under "Indoor"
    And plant "Rose Plant" should show category "Palms" under "Outdoor"

  @plant @TC_UI_PLANTMGMT_002
  Scenario: Admin can find plants when searching by part of the name in a different letter case
    Given plant "Snake Plant" belongs to category "Cactus"
    And plant "Rose Plant" belongs to category "Palms"
    And the admin is on the Plant list page
    When the admin searches plants for "SNAKE"
    Then plant "Snake Plant" should be listed
    And plant "Rose Plant" should not be listed

  @plant @TC_UI_PLANTMGMT_003
  Scenario: Admin can see plants from every sub-category when filtering by a main category
    Given plant "Aloe Vera" belongs to category "Cactus"
    And plant "Peace Lily" belongs to category "Ferns"
    And plant "Rose Plant" belongs to category "Palms"
    And the admin is on the Plant list page
    When the admin filters plants by "All Indoor"
    Then plant "Aloe Vera" should be listed
    And plant "Peace Lily" should be listed
    And plant "Rose Plant" should not be listed

  @plant @TC_UI_PLANTMGMT_004 @BUG_PLANT_001
  Scenario: Admin sees the "Low" badge only when quantity is below 5
    Given the following plants exist:
      | name       | category | price | quantity |
      | Low Mint   | Cactus   | 10.00 | 4        |
      | Mint Plant | Cactus   | 10.00 | 5        |
    When the admin opens the Plant list page
    Then plant "Low Mint" should have a yellow "Low" badge
    And plant "Mint Plant" should not have a "Low" badge

  @plant @TC_UI_PLANTMGMT_005
  Scenario: Admin sees "No plants found" when no plants exist
    When the admin opens the Plant list page
    Then no plant rows should be listed
    And the plant list should say "No plants found"

  @plant @TC_UI_PLANTMGMT_006
  Scenario: Admin sees only sub-categories in the Category dropdown on the Add Plant page
    When the admin is on the Add Plant page
    Then the Category dropdown should start with "Select a category"
    And "Cactus" should be selectable under the group "Indoor"
    And "Indoor" should not be a selectable category

  @plant @TC_UI_PLANTMGMT_007
  Scenario: Admin can create a plant when valid fields are submitted with spaces around the name
    Given the admin is on the Add Plant page
    When the admin saves a plant named "  UI Jade Plant  " in category "Cactus" with price "12.5" and quantity "5"
    Then the Plant list page should be open
    And the plant page message should be "Plant created successfully"
    And the plant list should show "UI Jade Plant" with price "12.50" and quantity "5"
    And exactly 1 plant named "UI Jade Plant" should exist

  @plant
  Scenario Outline: Admin cannot create a plant with an invalid value - <case>
    Given the admin is on the Add Plant page
    When the admin saves a plant named "<name>" in category "Cactus" with price "<price>" and quantity "<quantity>"
    Then the admin should stay on the Add Plant page
    And the plant "<field>" error should read "<error>"
    And exactly 0 plant named "<name>" should exist

    @TC_UI_PLANTMGMT_008
    Examples:
      | case       | name | price | quantity | field | error                  |
      | empty name |      | 12.50 | 5        | name  | Plant name is required |

    @TC_UI_PLANTMGMT_009
    Examples:
      | case               | name                       | price | quantity | field | error                                       |
      | 26-character name  | ABCDEFGHIJKLMNOPQRSTUVWXYZ | 12.50 | 5        | name  | Plant name must be between 3 and 25 characters |

    @TC_UI_PLANTMGMT_011
    Examples:
      | case              | name          | price | quantity | field    | error                       |
      | negative quantity | Negative Mint | 10.00 | -1       | quantity | Quantity cannot be negative |

    @TC_UI_PLANTMGMT_013 @BUG_PLANT_002
    Examples:
      | case       | name            | price | quantity | field | error                       |
      | zero price | Zero Price Fern | 0     | 5        | price | Price must be greater than 0 |

  @plant @TC_UI_PLANTMGMT_010
  Scenario: Admin cannot create a plant when the name duplicates an existing plant in a different letter case
    Given plant "Snake Plant" belongs to category "Cactus"
    And the admin is on the Add Plant page
    When the admin saves a plant named "sNaKe pLaNt" in category "Cactus" with price "12.50" and quantity "5"
    Then the plant "name" error should read "Plant name already exists"
    And the admin should stay on the Add Plant page
    And exactly 1 plant named "Snake Plant" should exist

  @plant @TC_UI_PLANTMGMT_012
  Scenario: Admin can update the price and quantity of a plant when valid values are saved
    Given the following plants exist:
      | name         | category | price | quantity |
      | UI Edit Aloe | Cactus   | 20.00 | 3        |
    And the admin is on the Edit Plant page for "UI Edit Aloe"
    When the admin changes the price to "30.25" and the quantity to "8" and saves
    Then the Plant list page should be open
    And the plant page message should be "Plant updated successfully"
    And the plant list should show "UI Edit Aloe" with price "30.25" and quantity "8"

  @plant @TC_UI_PLANTMGMT_014
  Scenario: Admin cannot delete a plant that has sales records
    Given plant "Sold Palm" belongs to category "Palms"
    And plant "Sold Palm" has been sold once
    And the admin is on the Plant list page
    When the admin clicks Delete on plant "Sold Palm"
    Then the delete prompt should ask 'Are you sure you want to delete the plant "Sold Palm"?' with "Cancel" and "Delete" buttons
    When the admin confirms deleting the plant
    Then the plant page message should be "Plant cannot be deleted because it has sales records."
    And plant "Sold Palm" should be listed

  @plant @TC_UI_PLANTMGMT_015
  Scenario: Admin can delete a plant that has no sales records
    Given plant "Unused Fern" belongs to category "Ferns"
    And the admin is on the Plant list page
    When the admin clicks Delete on plant "Unused Fern"
    Then the delete prompt should ask 'Are you sure you want to delete the plant "Unused Fern"?' with "Cancel" and "Delete" buttons
    When the admin confirms deleting the plant
    Then the plant page message should be "Plant deleted successfully"
    And plant "Unused Fern" should not be listed
