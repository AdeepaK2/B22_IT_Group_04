# Area: SHP – Plant Catalog & Purchasing (owner: Dinushi).
# Test cases TC_API_PLANT_001–015 from api.xlsx, adapted to create scenario-owned fixtures.

@catalog
Feature: Plant Catalog and Purchasing API
  As a Guest or Client, I can browse plants and make purchases through the public and Client APIs.

  Background:
    Given the admin is authenticated with the API
    And the following categories exist:
      | name       | parent  |
      | Indoor     |         |
      | Succulents | Indoor  |
      | Foliage    | Indoor  |
      | Outdoor    |         |
      | Ferns      | Outdoor |
    And the following plants exist:
      | name       | category   | price   | quantity |
      | Aloe Vera  | Succulents | 100.00  | 5        |
      | Cactus     | Succulents | 400.00  | 5        |
      | Snake Plant| Foliage    | 200.00  | 5        |
      | Echeveria  | Succulents | 150.00  | 4        |
      | Peace Lily | Foliage    | 1250.00 | 0        |
      | Fern       | Ferns      | 300.00  | 5        |

  @TC_API_PLANT_001
  Scenario: Guest retrieves the first catalog page in ascending name order by default
    When a guest requests the default catalog page
    Then the response status code should be 200
    And the catalog response should have defaults page 1 and size 12
    And the catalog plant names should be in ascending order

  @TC_API_PLANT_002
  Scenario: Guest searches plant names without case sensitivity
    When a guest searches the catalog for "aLoE"
    Then the response status code should be 200
    And the catalog should contain only plants matching "aLoE"

  @TC_API_PLANT_003
  Scenario: Main category filter includes plants from its subcategories and excludes other main categories
    When a guest filters the catalog by the "Indoor" category
    Then the response status code should be 200
    And the catalog should contain plants in the "Indoor" category tree only

  @TC_API_PLANT_004
  Scenario: Guest can sort catalog plants by descending price
    When a guest sorts the catalog by price descending
    Then the response status code should be 200
    And the catalog prices should be in descending order

  @TC_API_PLANT_005
  Scenario: Catalog rejects page zero
    When a guest requests catalog page zero
    Then the response status code should be 400
    And the response should fail with message "Validation failed"

  @TC_API_PLANT_006
  Scenario: Catalog exposes stock labels and buying eligibility at the stock boundaries
    Given a catalog plant "Single Stock Plant" in category "Foliage" costs 10.00 and has quantity 1
    And a catalog plant "Threshold Stock Plant" in category "Foliage" costs 10.00 and has quantity 5
    When a guest retrieves all catalog plants
    Then the response status code should be 200
    And catalog stock display should follow the SRS rules

  @TC_API_PLANT_007
  Scenario: Guest retrieves public plant details including category hierarchy
    When a guest retrieves catalog details for "Aloe Vera"
    Then the response status code should be 200
    And catalog details should describe "Aloe Vera" in "Indoor > Succulents" at price 100.00

  @TC_API_PLANT_008
  Scenario: Unknown public plant ID returns not found
    When a guest retrieves catalog details for plant ID 999999
    Then the response status code should be 404
    And the response should fail with message "Plant not found"

  @TC_API_PLANT_009
  Scenario: Authenticated Client retrieves exact buy information
    Given the client is authenticated with the API
    When the client retrieves buy information for "Snake Plant"
    Then the response status code should be 200
    And buy information should be for "Snake Plant" at 200.00 with stock 5

  @TC_API_PLANT_010
  Scenario: Guest cannot retrieve buy information
    When a guest retrieves buy information for "Snake Plant"
    Then the response status code should be 401
    And the response should fail with message "Authentication required"

  @TC_API_PLANT_011
  Scenario: Client purchase calculates total and reduces stock
    Given the client is authenticated with the API
    When the client purchases 2 of "Snake Plant"
    Then the response status code should be 201
    And the purchase total should be 400.00
    And the buy information for "Snake Plant" should show stock 3

  @TC_API_PLANT_012
  Scenario: Purchase rejects quantity zero without changing stock
    Given the client is authenticated with the API
    When the client attempts to purchase 0 of "Snake Plant"
    Then the response status code should be 400
    And the response error for "quantity" should be "Quantity must be greater than 0"
    And the buy information for "Snake Plant" should show stock 5

  @TC_API_PLANT_013
  Scenario: Purchase rejects a quantity greater than available stock
    Given the client is authenticated with the API
    When the client attempts to purchase 6 of "Snake Plant"
    Then the response status code should be 400
    And the response should contain the current stock validation message
    And the buy information for "Snake Plant" should show stock 5

  @TC_API_PLANT_014
  Scenario: Purchase rejects an out-of-stock plant
    Given the client is authenticated with the API
    When the client attempts to purchase 1 of "Peace Lily"
    Then the response status code should be 409
    And the response should fail with message "This plant is out of stock"

  @TC_API_PLANT_015
  Scenario: Client purchase history returns the Client's purchases newest first with default pagination
    Given the client is authenticated with the API
    And a second Client has purchased "Aloe Vera"
    When the client purchases 1 of "Snake Plant"
    And the client purchases 1 of "Aloe Vera"
    And the client retrieves purchase history
    Then the response status code should be 200
    And purchase history should use default pagination, newest-first ordering and exclude the other Client's purchase
