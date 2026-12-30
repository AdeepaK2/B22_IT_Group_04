# Area: PLT – Plant Management (owner: Prakasan.R, 224152U) – SRS 6.4
# API test cases TC_API_PLANTMGMT_001 – 015 (ITQA.xlsx, sheet "Renulucshmi-API").
# Every scenario starts with no categories, plants or sales (see support/plant/hooks.ts).

@plant
Feature: Plant Management API
  As an Admin, I manage plants through the Admin API,
  so that the store sells correctly described and priced plants.

  Background:
    Given the admin is authenticated with the API
    And the following categories exist:
      | name    | parent  |
      | Indoor  |         |
      | Cactus  | Indoor  |

  @TC_API_PLANTMGMT_001
  Scenario: Admin gets plants in descending price order when sortBy=price and sortDir=desc are requested
    Given the following plants exist:
      | name           | category | price  | quantity |
      | Sort Low Fern  | Cactus   | 10.00  | 5        |
      | Sort High Fern | Cactus   | 100.00 | 5        |
      | Sort Mid Fern  | Cactus   | 50.00  | 5        |
    When the admin lists plants searching "Sort" sorted by "price" in "desc" order
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the listed plants should be, in order:
      | name           | price |
      | Sort High Fern | 100   |
      | Sort Mid Fern  | 50    |
      | Sort Low Fern  | 10    |

  Scenario Outline: Admin can create a plant via API with valid values - <case>
    When the admin creates a plant via API named "<name>" in category "Cactus" with price <price> and quantity <quantity>
    Then the response status code should be 201
    And the response content type should be "application/json"
    And the response should be successful with message "Plant created successfully"
    And the returned plant should be "<name>" in category "Cactus" with price <price> and quantity <quantity>
    And the saved plant should be "<name>" in category "Cactus" with price <price> and quantity <quantity>

    @TC_API_PLANTMGMT_002
    Examples:
      | case                 | name       | price | quantity |
      | all mandatory fields | Jade Plant | 12.50 | 5        |

    @TC_API_PLANTMGMT_004
    Examples:
      | case                  | name         | price    | quantity |
      | maximum price 10000.00 | Premium Palm | 10000.00 | 1        |

  @TC_API_PLANTMGMT_007
  Scenario: Admin can create a plant via API when its quantity is zero
    When the admin creates a plant via API named "Dormant Fern" in category "Cactus" with price 10.00 and quantity 0
    Then the response status code should be 201
    And the response content type should be "application/json"
    And the response should be successful with message "Plant created successfully"
    And the returned plant should be "Dormant Fern" in category "Cactus" with price 10.00 and quantity 0
    And the returned plant should be flagged as low stock
    And the saved plant should be "Dormant Fern" in category "Cactus" with price 10.00 and quantity 0

  @TC_API_PLANTMGMT_003
  Scenario: Admin cannot create a plant via API when its name duplicates an existing name in another letter case
    Given plant "Snake Plant" belongs to category "Cactus"
    When the admin creates a plant via API named "sNaKe pLaNt" in category "Cactus" with price 12.50 and quantity 5
    Then the response status code should be 409
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "name" should be "Plant name already exists"
    And exactly 1 plant named "Snake Plant" should exist

  Scenario Outline: Admin cannot create a plant via API with an invalid value - <case>
    When the admin creates a plant via API named "<name>" in category "Cactus" with price <price> and quantity <quantity>
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "<field>" should be "<error>"
    And exactly 0 plant named "<name>" should exist

    @TC_API_PLANTMGMT_005
    Examples:
      | case                | name        | price    | quantity | field | error                         |
      | price above maximum | Costly Palm | 10000.01 | 1        | price | Price cannot exceed 10000.00 |

    @TC_API_PLANTMGMT_006
    Examples:
      | case                 | name           | price  | quantity | field | error                                 |
      | three decimal places | Precision Fern | 10.501 | 1        | price | Price can have at most 2 decimal places |

    @TC_API_PLANTMGMT_008
    Examples:
      | case              | name          | price | quantity | field    | error                       |
      | negative quantity | Negative Fern | 10.00 | -1       | quantity | Quantity cannot be negative |

    @TC_API_PLANTMGMT_015 @BUG_PLANT_002 @known-bug @BUG-005
    Examples:
      | case       | name            | price | quantity | field | error                       |
      | zero price | Zero Price Mint | 0     | 1        | price | Price must be greater than 0 |

  @TC_API_PLANTMGMT_009
  Scenario: Admin cannot create a plant via API when categoryId refers to a main category
    When the admin creates a plant via API named "Wrong Category Palm" in category "Indoor" with price 10.00 and quantity 1
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "categoryId" should be "Category must be a sub-category"
    And exactly 0 plant named "Wrong Category Palm" should exist

  @TC_API_PLANTMGMT_010
  Scenario: Admin can update the price and quantity of a plant via API when valid values are provided
    Given the following plants exist:
      | name          | category | price | quantity |
      | API Edit Aloe | Cactus   | 20.00 | 3        |
    When the admin updates plant "API Edit Aloe" via API with price 30.25 and quantity 8
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the response should be successful with message "Plant updated successfully"
    And the returned plant should be "API Edit Aloe" in category "Cactus" with price 30.25 and quantity 8
    And the saved plant should be "API Edit Aloe" in category "Cactus" with price 30.25 and quantity 8

  @TC_API_PLANTMGMT_011
  Scenario: Admin cannot delete a plant via API when it has sales records
    Given plant "Sold Palm" belongs to category "Cactus"
    And plant "Sold Palm" has been sold once
    When the admin deletes plant "Sold Palm" via API
    Then the response status code should be 409
    And the response content type should be "application/json"
    And the response should fail with message "Plant cannot be deleted because it has sales records."
    And fetching plant "Sold Palm" should return status 200

  @TC_API_PLANTMGMT_012
  Scenario: Admin can delete a plant via API when no sales records reference it
    Given plant "API Unused Fern" belongs to category "Cactus"
    When the admin deletes plant "API Unused Fern" via API
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the response should be successful with message "Plant deleted successfully"
    And fetching plant "API Unused Fern" should return status 404
    And fetching plant "API Unused Fern" should fail with message "Plant not found"

  @TC_API_PLANTMGMT_013
  Scenario: Guest cannot retrieve Admin plants via API when no token is provided
    When a guest requests the Admin plant list without a token
    Then the response status code should be 401
    And the response content type should be "application/json"
    And the response should fail with message "Authentication required"
    And the response should not contain data

  @TC_API_PLANTMGMT_014
  Scenario: Client cannot create a plant via API when a Client bearer token is used
    Given the client is authenticated with the API
    When the client tries to create a plant named "Forbidden Fern" in category "Cactus" with price 12.50 and quantity 4
    Then the response status code should be 403
    And the response content type should be "application/json"
    And the response should fail with message "You do not have permission to access this resource"
    And exactly 0 plant named "Forbidden Fern" should exist

  @BUG_PLANT_003 @known-bug @BUG-007
  Scenario: Admin gets the next plants in order on page 2 when the plant list is paged
    Given the following plants exist:
      | name           | category | price | quantity |
      | Page Plant 01  | Cactus   | 10.00 | 5        |
      | Page Plant 02  | Cactus   | 10.00 | 5        |
      | Page Plant 03  | Cactus   | 10.00 | 5        |
      | Page Plant 04  | Cactus   | 10.00 | 5        |
      | Page Plant 05  | Cactus   | 10.00 | 5        |
      | Page Plant 06  | Cactus   | 10.00 | 5        |
      | Page Plant 07  | Cactus   | 10.00 | 5        |
      | Page Plant 08  | Cactus   | 10.00 | 5        |
      | Page Plant 09  | Cactus   | 10.00 | 5        |
      | Page Plant 10  | Cactus   | 10.00 | 5        |
      | Page Plant 11  | Cactus   | 10.00 | 5        |
      | Page Plant 12  | Cactus   | 10.00 | 5        |
    When the admin lists plants page 2 with 10 per page sorted by "name" in "asc" order
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the listed plants should be, in order:
      | name          | price |
      | Page Plant 11 | 10    |
      | Page Plant 12 | 10    |
