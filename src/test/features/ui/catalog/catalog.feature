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
    And plant "Snake Plant" belongs to category "Succulents"
    When a guest opens the Plant Catalog
    Then the Client header should show a guest on the Plants page
    And plant card "Aloe Vera" should show category "Indoor > Succulents", price "100.00" and badge "In Stock"
    And plant card "Aloe Vera" should show "In Stock" and an enabled Buy button
    And the catalog page should show 2 plants and the summary "Showing 1–2 of 2 plants"

  @TC_UI_PLANT_002
  Scenario: Guest can search by a partial name with either Enter or Search
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Succulents | Indoor  |
    And plant "Aloe Vera" belongs to category "Succulents"
    And plant "Snake Plant" belongs to category "Succulents"
    When a guest opens the Plant Catalog
    And the guest searches the catalog for "aLoE" with Enter
    Then the catalog should show these plants, in order:
      | name      |
      | Aloe Vera |
    And the catalog address should contain "search=aLoE"
    When the guest refreshes the catalog
    Then the catalog should show these plants, in order:
      | name      |
      | Aloe Vera |
    And the catalog filters should show search "aLoE", category "All categories" and sort "Name (A to Z)"
    When the guest resets the catalog filters
    And the guest searches the catalog for "aLoE" with the Search button
    Then the catalog should show these plants, in order:
      | name      |
      | Aloe Vera |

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
    Then the catalog Category filter should start with "All categories"
    And the catalog Category filter should list under "Indoor":
      | option     |
      | All Indoor |
      | Foliage    |
      | Succulents |
    When the guest filters the catalog by "All Indoor"
    Then the catalog should show these plants, in order:
      | name        |
      | Aloe Vera   |
      | Snake Plant |

  @TC_UI_PLANT_004
  Scenario: Client filters by subcategory and Reset clears catalog state
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Succulents | Indoor  |
      | Foliage    | Indoor  |
    And plant "Aloe Vera" belongs to category "Succulents"
    And plant "Snake Plant" belongs to category "Foliage"
    And the client is logged in to the Client App
    When the client opens the Plant Catalog
    And the client filters the catalog by "Succulents"
    Then the catalog should show these plants, in order:
      | name      |
      | Aloe Vera |
    When the client searches the catalog for "a" with the Search button
    And the client sorts the catalog by "Price (low to high)"
    Then the catalog filters should show search "a", category "Succulents" and sort "Price (low to high)"
    When the client resets the catalog filters
    Then the catalog filters should show search "", category "All categories" and sort "Name (A to Z)"
    And the catalog should show these plants, in order:
      | name        |
      | Aloe Vera   |
      | Snake Plant |

  @TC_UI_PLANT_005
  Scenario: Guest sees formatted prices after choosing descending sort
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Succulents | Indoor  |
    And the following plants exist:
      | name         | category   | price   | quantity |
      | Aloe Vera    | Succulents | 100.00  | 5        |
      | Cactus       | Succulents | 400.00  | 5        |
      | Premium Fern | Succulents | 1250.00 | 5        |
    When a guest opens the Plant Catalog
    And the guest sorts the catalog by "Price (high to low)"
    Then the catalog should show these plants, in order:
      | name         | price    |
      | Premium Fern | 1,250.00 |
      | Cactus       | 400.00   |
      | Aloe Vera    | 100.00   |

  @TC_UI_PLANT_006 @known-bug @BUG-010
  Scenario: Client cannot buy a plant with zero stock
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Foliage    | Indoor  |
    And the following plants exist:
      | name       | category | price  | quantity |
      | Peace Lily | Foliage  | 50.00  | 0        |
    And the client is logged in to the Client App
    When the client opens the Plant Catalog
    Then plant card "Peace Lily" should show "Out of Stock" and a disabled Buy button
    When the client opens Plant Details for "Peace Lily"
    Then Plant Details should show "Out of Stock" and a disabled Buy button
    When the client opens the Buy Plant page for "Peace Lily"
    Then the Buy Plant page should show "This plant is out of stock" and a disabled Confirm Purchase button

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
    And the guest sorts the catalog by "Price (high to low)"
    And the guest opens Plant Details for "Aloe Vera"
    Then Plant Details should show "Aloe Vera" in "Indoor > Succulents" at "100.00"
    And the browser tab title should be "Aloe Vera | QA Training App"
    When the guest returns to the catalog
    Then the catalog filters should show search "", category "Succulents" and sort "Price (high to low)"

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
    Then the Client Login page should return to the Buy Plant page of "Snake Plant" after login
    When the client logs in through the login form
    Then the Buy Plant page should show "Snake Plant", price "200.00" and stock "10"
    And the purchase quantity should be "1"
    And Total Price should show "200.00"

  @TC_UI_PLANT_010 @known-bug @BUG-011
  Scenario: Total Price recalculates for valid quantities and shows a dash for fractional quantity
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Foliage    | Indoor  |
    And the following plants exist:
      | name        | category | price  | quantity |
      | Snake Plant | Foliage  | 200.00 | 10       |
    And the client is logged in to the Client App
    When the client opens the Buy Plant page for "Snake Plant"
    And the client enters purchase quantity "3"
    Then Total Price should show "600.00"
    When the client enters purchase quantity "6"
    Then Total Price should show "1,200.00"
    When the client enters purchase quantity "10"
    Then Total Price should show "2,000.00"
    When the client enters purchase quantity "1.5"
    Then Total Price should show "–"

  @TC_UI_PLANT_011 @known-bug @BUG-012
  Scenario: Invalid purchase quantities show the correct field message and do not buy
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Foliage    | Indoor  |
    And the following plants exist:
      | name        | category | price  | quantity |
      | Snake Plant | Foliage  | 200.00 | 10       |
    And the client is logged in to the Client App
    When the client opens the Buy Plant page for "Snake Plant"
    And the client submits purchase quantity "0"
    Then the quantity error should read "Quantity must be greater than 0"
    And available stock should show "10"
    When the client submits purchase quantity ""
    Then the quantity error should read "Quantity is required"
    When the client submits purchase quantity "2.5"
    Then the quantity error should read "Quantity must be a whole number"
    And available stock should show "10"

  @TC_UI_PLANT_012
  Scenario: Purchase above available stock shows the exact stock validation message
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Foliage    | Indoor  |
    And the following plants exist:
      | name      | category | price  | quantity |
      | Echeveria | Foliage  | 20.00  | 4        |
    And the client is logged in to the Client App
    When the client opens the Buy Plant page for "Echeveria"
    And the client submits purchase quantity "5"
    Then the quantity error should read "Only 4 items available in stock"
    And available stock should show "4"

  @TC_UI_PLANT_013 @known-bug @BUG-009 @BUG-013
  Scenario: Successful purchase creates one record and reduces inventory
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Foliage    | Indoor  |
    And the following plants exist:
      | name        | category | price  | quantity |
      | Snake Plant | Foliage  | 200.00 | 10       |
    And the client is logged in to the Client App
    When the client opens the Buy Plant page for "Snake Plant"
    And the client double-clicks Confirm Purchase for quantity "2"
    Then the browser should be on "/client/purchases"
    And the My Purchases message should be "Purchase completed successfully."
    And My Purchases should list:
      | plant       | quantity | unit price | total  |
      | Snake Plant | 2        | 200.00     | 400.00 |
    And the latest purchase date should be shown in Sri Lanka time
    When the client opens the Buy Plant page for "Snake Plant"
    Then available stock should show "8"

  @TC_UI_PLANT_014
  Scenario: Guest is redirected to My Purchases and sees the Client header
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Succulents | Indoor  |
    And plant "Aloe Vera" belongs to category "Succulents"
    When a guest opens My Purchases
    Then the Client Login page should return to "/client/purchases" after login
    When the client logs in through the login form
    Then the browser should be on "/client/purchases"
    And the My Purchases table should be displayed
    And the Client header should show the logged-in client on the My Purchases page

  @TC_UI_PLANT_015
  Scenario: Catalog shows 12 plants per page and retains page two after refresh
    Given the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Foliage    | Indoor  |
    And the following plants exist:
      | name          | category | price | quantity |
      | Page Plant 01 | Foliage  | 10.00 | 5        |
      | Page Plant 02 | Foliage  | 10.00 | 5        |
      | Page Plant 03 | Foliage  | 10.00 | 5        |
      | Page Plant 04 | Foliage  | 10.00 | 5        |
      | Page Plant 05 | Foliage  | 10.00 | 5        |
      | Page Plant 06 | Foliage  | 10.00 | 5        |
      | Page Plant 07 | Foliage  | 10.00 | 5        |
      | Page Plant 08 | Foliage  | 10.00 | 5        |
      | Page Plant 09 | Foliage  | 10.00 | 5        |
      | Page Plant 10 | Foliage  | 10.00 | 5        |
      | Page Plant 11 | Foliage  | 10.00 | 5        |
      | Page Plant 12 | Foliage  | 10.00 | 5        |
      | Page Plant 13 | Foliage  | 10.00 | 5        |
      | Page Plant 14 | Foliage  | 10.00 | 5        |
      | Page Plant 15 | Foliage  | 10.00 | 5        |
    When a guest opens the Plant Catalog
    Then the catalog page should show 12 plants and the summary "Showing 1–12 of 15 plants"
    When the guest moves to catalog page 2
    Then the catalog page should show 3 plants and the summary "Showing 13–15 of 15 plants"
    When the guest refreshes the catalog
    Then the catalog address should contain "page=2"
    And the catalog page should show 3 plants and the summary "Showing 13–15 of 15 plants"
