# Area: SAL – Sales Management (owner: Nethmal, 224065F) – SRS 6.5
# API test cases TC_API_SALES_001 – TC_API_SALES_015 (ITQA test cases.xlsx, sheet "Nethmal-API").
# Every scenario starts with no sales, plants or categories (see support/sales/hooks.ts).
# "sold at" is a UTC instant written to the test database: the API stamps every new sale with the current time.

Feature: Sales Management API
  As an Admin, I sell plants and review Admin sales and Client purchases through the Admin API,
  so that both kinds of sale share one inventory and can be searched, filtered, paged and deleted.

  Background:
    Given the admin is authenticated with the API
    And the following categories exist:
      | name   | parent |
      | Indoor |        |
      | Palms  | Indoor |

  @sales @TC_API_SALES_001
  Scenario: Admin can list mixed sales in newest-first order using the default query
    Given the following plants exist:
      | name        | category | price | quantity |
      | Snake Plant | Palms    | 7.25  | 10       |
      | Monstera    | Palms    | 11.50 | 10       |
      | Areca Palm  | Palms    | 4.00  | 10       |
    And the following sales exist, oldest first:
      | plant       | quantity | customer  |
      | Snake Plant | 1        | Admin     |
      | Monstera    | 2        | api_buyer |
      | Areca Palm  | 3        | Admin     |
    When the admin lists sales with the default query
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the response should be successful with message "Sales retrieved successfully"
    And the sales page should report page 1, size 10, 3 sales in total and 1 page
    And the listed sales should be, in order:
      | sale        | plant       | quantity | unit price | total | customer  | customer type |
      | Areca Palm  | Areca Palm  | 3        | 4.00       | 12.00 | Admin     | ADMIN         |
      | Monstera    | Monstera    | 2        | 11.50      | 23.00 | api_buyer | CLIENT        |
      | Snake Plant | Snake Plant | 1        | 7.25       | 7.25  | Admin     | ADMIN         |
    And each listed sold date should end in Z and match the time saved for that sale within 1 microsecond

  @sales @TC_API_SALES_002
  Scenario: Admin gets sales by Sri Lanka date when filtering by an inclusive sold-date range
    Given the following plants exist:
      | name        | category | price | quantity |
      | Snake Plant | Palms    | 7.25  | 10       |
    And the following sales exist, oldest first:
      | sale | plant       | quantity | customer | sold at              |
      | S1   | Snake Plant | 1        | Admin    | 2026-11-15T23:59:59Z |
      | S2   | Snake Plant | 1        | Admin    | 2026-11-16T00:00:00Z |
      | S3   | Snake Plant | 1        | Admin    | 2026-11-17T23:59:59Z |
      | S4   | Snake Plant | 1        | Admin    | 2026-11-18T00:00:00Z |
    When the admin lists sales with:
      | soldFrom | 2026-11-16 |
      | soldTo   | 2026-11-17 |
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the response should be successful with message "Sales retrieved successfully"
    And the listed sales should be, in order:
      | sale | sold date            |
      | S2   | 2026-11-16T00:00:00Z |
      | S1   | 2026-11-15T23:59:59Z |
    And the total number of listed sales should be 2

  @sales @TC_API_SALES_003
  Scenario: Admin gets a validation error when soldFrom is later than soldTo
    When the admin lists sales with:
      | soldFrom | 2026-11-20 |
      | soldTo   | 2026-11-19 |
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "soldFrom must be on or before soldTo"
    And the response should not contain data
    And the response should not contain errors

  @sales @TC_API_SALES_004
  Scenario: Admin gets only sales that match search, customer type and sold date together
    Given the following plants exist:
      | name        | category | price | quantity |
      | Snake Plant | Palms    | 7.25  | 20       |
      | Monstera    | Palms    | 11.50 | 20       |
    And the following sales exist, oldest first:
      | sale              | plant       | quantity | customer  | sold at              |
      | Snake client 16th | Snake Plant | 1        | api_buyer | 2026-11-16T06:00:00Z |
      | Snake client A    | Snake Plant | 1        | api_buyer | 2026-11-17T05:00:00Z |
      | Snake client B    | Snake Plant | 2        | api_buyer | 2026-11-17T06:00:00Z |
      | Monstera client   | Monstera    | 1        | api_buyer | 2026-11-17T07:00:00Z |
      | Snake admin       | Snake Plant | 1        | Admin     | 2026-11-17T08:00:00Z |
    When the admin lists sales with:
      | search       | snake      |
      | customerType | CLIENT     |
      | soldFrom     | 2026-11-17 |
      | soldTo       | 2026-11-17 |
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the response should be successful with message "Sales retrieved successfully"
    And the listed sales should be, in order:
      | sale           | plant       | customer type |
      | Snake client B | Snake Plant | CLIENT        |
      | Snake client A | Snake Plant | CLIENT        |
    And the total number of listed sales should be 2

  @sales @TC_API_SALES_005
  Scenario: Admin gets distinct sorted pages and an empty page beyond the last result
    Given the following plants exist:
      | name        | category | price | quantity |
      | Snake Plant | Palms    | 7.25  | 10       |
    And the following sales exist, oldest first:
      | sale | plant       | quantity | customer |
      | Q2   | Snake Plant | 2        | Admin    |
      | Q3   | Snake Plant | 3        | Admin    |
      | Q1   | Snake Plant | 1        | Admin    |
    When the admin requests sales pages 1 to 3 with:
      | size    | 2        |
      | sortBy  | quantity |
      | sortDir | asc      |
    Then every sales page response should have content type "application/json", status code 200 and message "Sales retrieved successfully"
    And the sales pages should contain, in order:
      | page | sales  | quantities |
      | 1    | Q1, Q2 | 1, 2       |
      | 2    | Q3     | 3          |
      | 3    |        |            |
    And no sale should appear on more than one page
    And every sales page should report its requested page, size 2, 3 sales in total and 2 pages

  @sales @TC_API_SALES_006
  Scenario: Admin gets only plants with positive stock in name order for the sale dropdown
    Given the following plants exist:
      | name        | category | price | quantity |
      | Yucca       | Palms    | 9.50  | 3        |
      | Areca Palm  | Palms    | 4.00  | 0        |
      | Snake Plant | Palms    | 7.25  | 2        |
    When the admin requests the in-stock plants for the sale dropdown
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the response should be successful with message "In-stock plants retrieved successfully"
    And the in-stock plants should be, in order:
      | name        | price | quantity | label                  |
      | Snake Plant | 7.25  | 2        | Snake Plant (Stock: 2) |
      | Yucca       | 9.50  | 3        | Yucca (Stock: 3)       |
    And plant "Areca Palm" should not be among the in-stock plants

  @sales @TC_API_SALES_007
  Scenario: Admin can sell one in-stock plant and reduce its stock by one
    Given the following plants exist:
      | name        | category | price | quantity |
      | Snake Plant | Palms    | 7.25  | 5        |
    And the admin has recorded the number of sales matching "Snake Plant"
    When the admin sells 1 unit of "Snake Plant"
    Then the response status code should be 201
    And the response content type should be "application/json"
    And the response should be successful with message "Sale completed successfully"
    And the returned sale should be a new Admin sale of 1 "Snake Plant" at unit price 7.25 and total 7.25
    And plant "Snake Plant" should have stock 4
    And the sales matching "Snake Plant" should include the new sale and be one more than recorded

  @sales @TC_API_SALES_008
  Scenario: Admin gets both required-field errors when submitting an empty sale request
    Given the following plants exist:
      | name        | category | price | quantity |
      | Snake Plant | Palms    | 7.25  | 5        |
    And the following sales exist, oldest first:
      | plant       | quantity | customer |
      | Snake Plant | 1        | Admin    |
    And the admin has recorded the number of sales
    And the admin has recorded the stock of plant "Snake Plant"
    When the admin submits a sale with an empty body
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "plantId" should be "Plant is required"
    And the response error for "quantity" should be "Quantity is required"
    And the number of sales should be the recorded number
    And plant "Snake Plant" should still have its recorded stock

  @sales @TC_API_SALES_009
  Scenario: Admin cannot create a sale when the supplied plant ID does not exist
    Given the following plants exist:
      | name        | category | price | quantity |
      | Snake Plant | Palms    | 7.25  | 5        |
    And the following sales exist, oldest first:
      | plant       | quantity | customer |
      | Snake Plant | 1        | Admin    |
    And the admin has recorded the number of sales
    And the admin has picked a positive plant ID that does not exist
    When the admin sells 1 unit of the plant with that ID
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "plantId" should be "Plant not found"
    And the number of sales should be the recorded number

  @sales @TC_API_SALES_010
  Scenario: Admin cannot create a sale with a quantity of zero or minus one
    Given the following plants exist:
      | name        | category | price | quantity |
      | Snake Plant | Palms    | 7.25  | 5        |
    And the admin has recorded the number of sales
    When the admin sells 0 units of "Snake Plant"
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "quantity" should be "Quantity must be greater than 0"
    And plant "Snake Plant" should have stock 5
    And the number of sales should be the recorded number
    When the admin sells -1 units of "Snake Plant"
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "quantity" should be "Quantity must be greater than 0"
    And plant "Snake Plant" should have stock 5
    And the number of sales should be the recorded number

  @sales @TC_API_SALES_011
  Scenario: Admin cannot sell one unit more than the available stock
    Given the following plants exist:
      | name        | category | price | quantity |
      | Snake Plant | Palms    | 7.25  | 5        |
    And the admin has recorded the number of sales
    When the admin sells 6 units of "Snake Plant"
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "quantity" should be "Only 5 items available in stock"
    And plant "Snake Plant" should have stock 5
    And the number of sales should be the recorded number

  # Known bug: a Client purchase does not reduce the stock, so both requests succeed when the Client is first.
  @sales @concurrency @TC_API_SALES_012 @known-bug @BUG-009
  Scenario: Exactly one sale succeeds when Admin and Client request the last unit at the same time
    Given the client "api_buyer" is authenticated with the API
    And the following plants exist:
      | name   | category | price | quantity |
      | Clover | Palms    | 4.00  | 1        |
    And the admin has recorded the number of sales matching "Clover"
    And the client has recorded the number of their purchases
    When the admin and the client both try to buy the last unit of "Clover" at the same time
    Then both sale requests should return content type "application/json"
    And exactly one of the two requests should succeed with status code 201
    And the winning request should be successful with message "Sale completed successfully" for the admin or "Purchase completed successfully." for the client
    And the other request should fail with status code 409 and message "This plant is out of stock"
    And plant "Clover" should have stock 0
    And exactly one new "Clover" sale should be listed, with the customer type of the winner
    And the client's purchase count should have grown by one only if the client won

  @sales @TC_API_SALES_013
  Scenario: Client cannot create an Admin sale using a Client token
    Given the client "api_buyer" is authenticated with the API
    And the following plants exist:
      | name        | category | price | quantity |
      | Snake Plant | Palms    | 7.25  | 5        |
    And the admin has recorded the number of sales
    When the client tries to sell 1 unit of "Snake Plant" through the Admin sales API
    Then the response status code should be 403
    And the response content type should be "application/json"
    And the response should fail with message "You do not have permission to access this resource"
    And the number of sales should be the recorded number
    And plant "Snake Plant" should have stock 5

  @sales @TC_API_SALES_014
  Scenario: Admin can delete a Client sale from both lists and restore the purchased stock
    Given the following plants exist:
      | name        | category | price | quantity |
      | Monstera    | Palms    | 11.50 | 5        |
      | Snake Plant | Palms    | 7.25  | 5        |
    And the following sales exist, oldest first:
      | sale              | plant       | quantity | customer  |
      | Monstera purchase | Monstera    | 2        | api_buyer |
      | Other purchase    | Snake Plant | 1        | api_buyer |
    And plant "Monstera" has stock 3
    And plant "Monstera" should have stock 3
    And Admin Sales lists sale "Monstera purchase" as a Client sale that also appears in the purchases of "api_buyer"
    When the admin deletes sale "Monstera purchase"
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the response should be successful with message "Sale deleted successfully"
    And the response should not contain data
    And sale "Monstera purchase" should not be listed in any page of Admin sales matching "Monstera"
    And plant "Monstera" should have stock 5
    And sale "Monstera purchase" should not be in any page of the purchases of "api_buyer"
    And sale "Other purchase" should still be in the purchases of "api_buyer"

  @sales @TC_API_SALES_015
  Scenario: Admin gets a missing-sale error and stock stays unchanged when deletion is repeated
    Given the following plants exist:
      | name        | category | price | quantity |
      | Snake Plant | Palms    | 7.25  | 5        |
    And the following sales exist, oldest first:
      | sale         | plant       | quantity | customer |
      | Deleted sale | Snake Plant | 2        | Admin    |
    And sale "Deleted sale" has already been deleted once, restoring plant "Snake Plant" to stock 5
    When the admin deletes sale "Deleted sale"
    Then the response status code should be 404
    And the response content type should be "application/json"
    And the response should fail with message "Sale not found"
    And sale "Deleted sale" should not be listed in any page of Admin sales matching "Snake Plant"
    And plant "Snake Plant" should have stock 5
