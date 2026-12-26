# Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
# Test cases TC_UI_PLANT_001–015 from ITQA - Dinushi UI updated.xlsx.

@catalog
Feature: Plant Catalog and Purchasing UI
  As a Guest or Client, I can browse the plant catalog and complete purchases.

  Background:
    Given the admin is authenticated with the API

  @TC_UI_PLANT_001
  Scenario: Guest sees the catalog header and plant cards
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Succulents | Indoor  |
    And plant "Aloe Vera" belongs to category "Succulents"
    When a guest opens the Plant Catalog
    Then the catalog page should show the Guest header
    And the catalog should show plant card "Aloe Vera" with category "Indoor > Succulents" and price "100.00"
    And the catalog summary should show the result range

  @TC_UI_PLANT_002
  Scenario: Guest can search by a partial name with either Enter or Search
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Succulents | Indoor  |
    And plant "Aloe Vera" belongs to category "Succulents"
    And plant "Snake Plant" belongs to category "Succulents"
    When a guest searches the catalog for "aLoE" with Enter
    Then the catalog should show only plant card "Aloe Vera"
    And the catalog address and search field should retain "aLoE"
    When the guest refreshes the catalog
    Then the catalog should show only plant card "Aloe Vera"
    When a guest searches the catalog for "aLoE" with the Search button
    Then the catalog should show only plant card "Aloe Vera"

  @TC_UI_PLANT_003
  Scenario: All main category filter includes all its subcategories
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Succulents | Indoor  |
      | Foliage    | Indoor  |
      | Outdoor    |         |
      | Ferns      | Outdoor |
    And plant "Aloe Vera" belongs to category "Succulents"
    And plant "Snake Plant" belongs to category "Foliage"
    And plant "Fern" belongs to category "Ferns"
    When a guest opens the Plant Catalog
    Then the Category dropdown should contain grouped Indoor options
    When the guest filters the catalog by "All Indoor"
    Then the catalog should show plants "Aloe Vera" and "Snake Plant" but not "Fern"

  @TC_UI_PLANT_004
  Scenario: Client filters by subcategory and Reset clears catalog state
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Succulents | Indoor  |
      | Foliage    | Indoor  |
    And plant "Aloe Vera" belongs to category "Succulents"
    And plant "Snake Plant" belongs to category "Foliage"
    And the client is logged into the Client App
    When the guest filters the catalog by "Succulents"
    Then only plants in category path "Indoor > Succulents" should be shown
    When the guest searches the catalog for "a" with the Search button
    And the guest sorts by "Price (low to high)"
    And the guest resets the catalog filters
    Then catalog search, category and sort should show their default values
    And all catalog plants should be shown

  @TC_UI_PLANT_005
  Scenario: Guest sorts plants by descending price and sees formatted prices
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Succulents | Indoor  |
    And the following plants exist:
      | name       | category   | price   | quantity |
      | Aloe Vera  | Succulents | 100.00  | 5        |
      | Cactus     | Succulents | 400.00  | 5        |
      | Premium Fern | Succulents | 1250.00 | 5      |
    When a guest opens the Plant Catalog
    And the guest sorts by "Price (high to low)"
    Then the catalog prices should be formatted with two decimals

  @TC_UI_PLANT_006
  Scenario: Client cannot buy a plant with zero stock
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Foliage    | Indoor  |
    And the following plants exist:
      | name       | category | price  | quantity |
      | Peace Lily | Foliage  | 50.00  | 0        |
    And the client is logged into the Client App
    When the client opens the Plant Catalog
    Then plant card "Peace Lily" should show "Out of Stock" and a disabled Buy button
    When the client opens Plant Details for "Peace Lily"
    Then Plant Details should show "Out of Stock" and a disabled Buy button
    When the client opens the Buy Plant page for "Peace Lily" directly
    Then the Buy Plant page should show the out-of-stock message and disabled Confirm Purchase

  @TC_UI_PLANT_007
  Scenario: Stock badge boundary shows exact low count below five
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Foliage    | Indoor  |
    And the following plants exist:
      | name        | category | price  | quantity |
      | Echeveria   | Foliage  | 20.00  | 4        |
      | Snake Plant | Foliage  | 30.00  | 5        |
    When a guest opens the Plant Catalog
    Then plant card "Echeveria" should show "Only 4 left" and an enabled Buy button
    And plant card "Snake Plant" should show "In Stock" and an enabled Buy button

  @TC_UI_PLANT_008
  Scenario: Plant Details link and Back to Catalog preserve the catalog state
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Succulents | Indoor  |
    And plant "Aloe Vera" belongs to category "Succulents"
    When a guest opens the Plant Catalog
    And the guest filters the catalog by "Succulents"
    And the guest sorts by "Price (high to low)"
    And the guest opens Plant Details for "Aloe Vera"
    Then Plant Details should show "Aloe Vera" in "Indoor > Succulents" at "100.00"
    And the browser title should be "Aloe Vera | QA Training App"
    When the guest returns to the catalog
    Then the catalog should retain category "Succulents" and sort "Price (high to low)"

  @TC_UI_PLANT_009
  Scenario: Guest Buy redirects through login to the Buy Plant page
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Foliage    | Indoor  |
    And the following plants exist:
      | name        | category | price  | quantity |
      | Snake Plant | Foliage  | 200.00 | 10       |
    When a guest opens the Plant Catalog
    And the guest clicks Buy for "Snake Plant"
    Then the client login page should have a return address for the Buy Plant page
    When the client logs in through the login form
    Then the Buy Plant page should show "Snake Plant", price "200.00" and stock "10"
    And quantity should default to 1 and total price should be "200.00"

  @TC_UI_PLANT_010
  Scenario: Total Price recalculates for valid quantities and shows a dash for fractional quantity
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Foliage    | Indoor  |
    And the following plants exist:
      | name        | category | price  | quantity |
      | Snake Plant | Foliage  | 200.00 | 10       |
    And the client is logged into the Client App
    When the client opens the Buy Plant page for "Snake Plant"
    And the client enters purchase quantity "3"
    Then Total Price should show "600.00"
    When the client enters purchase quantity "6"
    Then Total Price should show "1,200.00"
    When the client enters purchase quantity "10"
    Then Total Price should show "2,000.00"
    When the client enters purchase quantity "1.5"
    Then Total Price should show "–"

  @TC_UI_PLANT_011
  Scenario: Invalid purchase quantities show the correct field message and do not buy
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Foliage    | Indoor  |
    And the following plants exist:
      | name        | category | price  | quantity |
      | Snake Plant | Foliage  | 200.00 | 10       |
    And the client is logged into the Client App
    When the client opens the Buy Plant page for "Snake Plant"
    And the client submits quantity "0"
    Then the quantity error should read "Quantity must be greater than 0"
    And available stock should remain "10"
    When the client submits an empty quantity
    Then the quantity error should read "Quantity is required"
    When the client submits quantity "2.5"
    Then the quantity error should read "Quantity must be a whole number"
    And available stock should remain "10"

  @TC_UI_PLANT_012
  Scenario: Purchase above available stock shows the exact stock validation message
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Foliage    | Indoor  |
    And the following plants exist:
      | name      | category | price  | quantity |
      | Echeveria | Foliage  | 20.00  | 4        |
    And the client is logged into the Client App
    When the client opens the Buy Plant page for "Echeveria"
    And the client submits quantity "5"
    Then the quantity error should read "Only 4 items available in stock"
    And available stock should remain "4"

  @TC_UI_PLANT_013
  Scenario: Successful purchase creates one record and reduces inventory
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Foliage    | Indoor  |
    And the following plants exist:
      | name        | category | price  | quantity |
      | Snake Plant | Foliage  | 200.00 | 10       |
    And the client is logged into the Client App
    When the client opens the Buy Plant page for "Snake Plant"
    And the client purchases quantity "2"
    Then the Client should be on My Purchases with success message "Purchase completed successfully."
    And the latest purchase should show "Snake Plant", quantity 2, unit price "200.00" and total "400.00"
    And the latest purchase date should be shown in Sri Lanka time
    When the client opens the Buy Plant page for "Snake Plant"
    Then available stock should show "8"

  @TC_UI_PLANT_014
  Scenario: Guest is redirected to My Purchases and a Client sees the empty state
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Succulents | Indoor  |
    And plant "Aloe Vera" belongs to category "Succulents"
    And a second Client has purchased "Aloe Vera"
    When a guest opens My Purchases
    Then the client login page should have a return address for My Purchases
    When the client logs in through the login form
    Then My Purchases should show the empty state and Browse plants button
    And the Client header should show the username and active My Purchases link
    When the client clicks Browse plants
    Then the Plant Catalog should be open

  @TC_UI_PLANT_015
  Scenario: Catalog shows 12 plants per page and retains page two after refresh
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Foliage    | Indoor  |
    And the following plants exist:
      | name         | category | price | quantity |
      | Page Plant 01| Foliage  | 10.00 | 5        |
      | Page Plant 02| Foliage  | 10.00 | 5        |
      | Page Plant 03| Foliage  | 10.00 | 5        |
      | Page Plant 04| Foliage  | 10.00 | 5        |
      | Page Plant 05| Foliage  | 10.00 | 5        |
      | Page Plant 06| Foliage  | 10.00 | 5        |
      | Page Plant 07| Foliage  | 10.00 | 5        |
      | Page Plant 08| Foliage  | 10.00 | 5        |
      | Page Plant 09| Foliage  | 10.00 | 5        |
      | Page Plant 10| Foliage  | 10.00 | 5        |
      | Page Plant 11| Foliage  | 10.00 | 5        |
      | Page Plant 12| Foliage  | 10.00 | 5        |
      | Page Plant 13| Foliage  | 10.00 | 5        |
      | Page Plant 14| Foliage  | 10.00 | 5        |
      | Page Plant 15| Foliage  | 10.00 | 5        |
    When a guest opens the Plant Catalog
    Then the first catalog page should show 12 plants and summary "Showing 1–12 of 15 plants"
    When the guest moves to catalog page 2
    Then the second catalog page should show 3 plants and summary "Showing 13–15 of 15 plants"
    When the guest refreshes the catalog
    Then catalog page 2 should still be shown
