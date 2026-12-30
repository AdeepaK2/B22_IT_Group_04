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
      | name        | category   | price   | quantity |
      | Aloe Vera   | Succulents | 100.00  | 5        |
      | Cactus      | Succulents | 400.00  | 5        |
      | Snake Plant | Foliage    | 200.00  | 5        |
      | Echeveria   | Succulents | 150.00  | 4        |
      | Peace Lily  | Foliage    | 1250.00 | 0        |
      | Fern        | Ferns      | 300.00  | 5        |

  @TC_API_PLANT_001
  Scenario: Guest retrieves the first catalog page in ascending name order by default
    When a guest requests the default catalog page
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the catalog page should report page 1, size 12 and 6 plants in total
    And the catalog plants should be, in order:
      | name        | price   |
      | Aloe Vera   | 100.00  |
      | Cactus      | 400.00  |
      | Echeveria   | 150.00  |
      | Fern        | 300.00  |
      | Peace Lily  | 1250.00 |
      | Snake Plant | 200.00  |

  @TC_API_PLANT_002
  Scenario: Guest searches plant names without case sensitivity
    When a guest searches the catalog for "aLoE"
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the catalog plants should be, in order:
      | name      | price  |
      | Aloe Vera | 100.00 |

  @TC_API_PLANT_003
  Scenario: Main category filter includes plants from its subcategories and excludes other main categories
    When a guest filters the catalog by category "Indoor"
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the catalog plants should be, in order:
      | name        | price   |
      | Aloe Vera   | 100.00  |
      | Cactus      | 400.00  |
      | Echeveria   | 150.00  |
      | Peace Lily  | 1250.00 |
      | Snake Plant | 200.00  |

  @TC_API_PLANT_004
  Scenario: Guest can sort catalog plants by descending price
    When a guest sorts the catalog by "price" in "desc" order
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the catalog plants should be, in order:
      | name        | price   |
      | Peace Lily  | 1250.00 |
      | Cactus      | 400.00  |
      | Fern        | 300.00  |
      | Snake Plant | 200.00  |
      | Echeveria   | 150.00  |
      | Aloe Vera   | 100.00  |

  @TC_API_PLANT_005
  Scenario: Catalog rejects page zero
    When a guest requests catalog page 0
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "Page must be 1 or greater"

  @TC_API_PLANT_006
  Scenario: Catalog exposes stock labels and buying eligibility at the stock boundaries
    Given the following plants exist:
      | name                  | category | price | quantity |
      | Single Stock Plant    | Foliage  | 10.00 | 1        |
      | Threshold Stock Plant | Foliage  | 10.00 | 5        |
    When a guest requests all catalog plants on one page
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the catalog should show this stock information:
      | name                  | stock status | stock label  | can buy | shown quantity |
      | Peace Lily            | OUT_OF_STOCK | Out of Stock | no      |                |
      | Single Stock Plant    | LOW_STOCK    | Only 1 left  | yes     | 1              |
      | Echeveria             | LOW_STOCK    | Only 4 left  | yes     | 4              |
      | Threshold Stock Plant | IN_STOCK     | In Stock     | yes     |                |

  @TC_API_PLANT_007
  Scenario: Guest retrieves public plant details including category hierarchy
    When a guest requests the catalog details of "Aloe Vera"
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the catalog details should be "Aloe Vera" in "Indoor > Succulents" at price 100.00

  @TC_API_PLANT_008
  Scenario: Unknown public plant ID returns not found
    When a guest requests the catalog details of plant ID 999999
    Then the response status code should be 404
    And the response content type should be "application/json"
    And the response should fail with message "Plant not found"

  @TC_API_PLANT_009
  Scenario: Authenticated Client retrieves exact buy information
    Given the client is authenticated with the API
    When the client requests the buy information of "Snake Plant"
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the buy information should be "Snake Plant" at unit price 200.00 with 5 in stock

  @TC_API_PLANT_010
  Scenario: Guest cannot retrieve buy information
    When a guest requests the buy information of "Snake Plant"
    Then the response status code should be 401
    And the response content type should be "application/json"
    And the response should fail with message "Authentication required"

  @TC_API_PLANT_011 @known-bug @BUG-009
  Scenario: Client purchase calculates total and reduces stock
    Given the client is authenticated with the API
    When the client buys 2 of "Snake Plant"
    Then the response status code should be 201
    And the response content type should be "application/json"
    And the returned purchase should be 2 of "Snake Plant" at unit price 200.00 and total 400.00
    And the buy information of "Snake Plant" should show 3 in stock

  @TC_API_PLANT_012
  Scenario: Purchase rejects quantity zero without changing stock
    Given the client is authenticated with the API
    When the client tries to buy 0 of "Snake Plant"
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "quantity" should be "Quantity must be greater than 0"
    And the buy information of "Snake Plant" should show 5 in stock

  @TC_API_PLANT_013
  Scenario: Purchase rejects a quantity greater than available stock
    Given the client is authenticated with the API
    When the client tries to buy 6 of "Snake Plant"
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "quantity" should be "Only 5 items available in stock"
    And the buy information of "Snake Plant" should show 5 in stock

  @TC_API_PLANT_014
  Scenario: Purchase rejects an out-of-stock plant
    Given the client is authenticated with the API
    When the client tries to buy 1 of "Peace Lily"
    Then the response status code should be 409
    And the response content type should be "application/json"
    And the response should fail with message "This plant is out of stock"
    And the buy information of "Peace Lily" should show 0 in stock

  # Known bug: the purchase list also returns the purchases of other Clients (SRS 7.6).
  @TC_API_PLANT_015 @known-bug
  Scenario: Client purchase history returns the Client's purchases newest first with default pagination
    Given the client "api_buyer" is authenticated with the API
    And the following sales exist, oldest first:
      | sale           | plant     | quantity | customer |
      | Other purchase | Aloe Vera | 1        | qa_other |
    When the client buys 1 of "Snake Plant"
    And the client buys 1 of "Aloe Vera"
    And the client requests their purchase history
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the purchase history should report page 1 and size 10
    And the purchase history should be, newest first:
      | plant       | quantity | total  |
      | Aloe Vera   | 1        | 100.00 |
      | Snake Plant | 1        | 200.00 |
    And sale "Other purchase" should not be in any page of the purchases of "api_buyer"
