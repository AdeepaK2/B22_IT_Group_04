# Area: SAL – Sales Management (owner: Nethmal, 224065F) – SRS 6.5
# UI test cases TC_UI_SALES_001 – TC_UI_SALES_015 (ITQA test cases.xlsx, sheet "Nethmal-UI").
# Every scenario starts with no sales, plants or categories (see support/sales/hooks.ts); test data is created
# through the API, then the Admin App is used. "sold at" is a UTC instant written to the test database;
# the Admin App shows times in Sri Lanka time (UTC+05:30).

Feature: Sales Management UI
  As an Admin, I use the Sales pages of the Admin App to sell plants and to review, search, filter,
  sort and delete Admin sales and Client purchases.

  Background:
    Given the admin is authenticated with the API
    And the following categories exist:
      | name   | parent |
      | Indoor |        |
      | Palms  | Indoor |

  @sales @TC_UI_SALES_001
  Scenario: Default Sales list shows both customer types in newest-first order
    Given the following plants exist:
      | name        | category | price | quantity |
      | Aloe Vera   | Palms    | 7.25  | 10       |
      | Peace Lily  | Palms    | 11.50 | 10       |
      | Bamboo Palm | Palms    | 5.00  | 2000     |
    And the following sales exist, oldest first:
      | plant       | quantity | customer | sold at              |
      | Aloe Vera   | 1        | Admin    | 2026-11-26T08:12:00Z |
      | Peace Lily  | 2        | qa_buyer | 2026-11-26T09:00:00Z |
      | Bamboo Palm | 1234     | Admin    | 2026-11-26T10:00:00Z |
    And the admin is logged in to the Admin App
    And the admin is on the Dashboard
    When the admin opens "Sales" from the left navigation
    Then the browser should be on "/admin/sales"
    And "Sales" should be highlighted in the left navigation
    And the Sales filters should show their defaults: customer type "All", an empty search and empty sold dates
    And the Sales table headers should be:
      | Plant | Quantity | Total price | Sold date | Customer | Actions |
    And every Sales row should have a "Delete" button
    And the Sales table should show, in order:
      | plant       | quantity | total price | sold date          | customer | admin badge |
      | Bamboo Palm | 1,234    | 6,170.00    | 26 Nov 2026, 15:30 | Admin    | yes         |
      | Peace Lily  | 2        | 23.00       | 26 Nov 2026, 14:30 | qa_buyer | no          |
      | Aloe Vera   | 1        | 7.25        | 26 Nov 2026, 13:42 | Admin    | yes         |
    When the admin views the Sales page at a width of 390 pixels
    Then every Sales table header should stay on one line
    And scrolling the Sales table horizontally should reveal the "Actions" column

  @sales @TC_UI_SALES_002
  Scenario: Admin sees the eleventh sale on page 2 when Sales has 11 records
    Given the following plants exist:
      | name      | category | price | quantity |
      | Aloe Vera | Palms    | 2.00  | 50       |
    And 11 Admin sales of one "Aloe Vera" each exist, numbered from #1 as the oldest
    And the admin is logged in to the Admin App
    When the admin opens the Sales page
    Then the Sales table should show sales #11 down to #2
    And the Sales summary should read "Showing 1–10 of 11 sales"
    And the Sales pagination should show the buttons:
      | Previous | 1 | 2 | Next |
    When the admin clicks "Next" in the Sales pagination
    Then the Sales table should show only sale "#1"
    And the Sales summary should read "Showing 11 of 11 sales"
    And the Sales page address should include page 2
    When the admin reloads the Sales page
    Then the Sales table should show only sale "#1"
    And the Sales summary should read "Showing 11 of 11 sales"
    When the admin clicks "Previous" in the Sales pagination
    Then the Sales table should show sales #11 down to #2
    And the Sales summary should read "Showing 1–10 of 11 sales"

  @sales @TC_UI_SALES_003
  Scenario: Admin can search sales by a partial plant name regardless of letter case
    Given the following plants exist:
      | name       | category | price | quantity |
      | Aloe Vera  | Palms    | 7.25  | 10       |
      | Peace Lily | Palms    | 11.50 | 10       |
    And the following sales exist, oldest first:
      | plant      | quantity | customer |
      | Aloe Vera  | 1        | Admin    |
      | Peace Lily | 1        | Admin    |
    And the admin is logged in to the Admin App
    And the admin opens the Sales page
    Then the Sales search box should be empty and show the placeholder "Plant name or username"
    When the admin searches Sales for "LoE" with the Search button
    Then the Sales table should show, in order:
      | plant     |
      | Aloe Vera |
    And the Sales pagination should be hidden
    When the admin searches Sales for "no_match_qa" with the Search button
    Then the Sales table should show the message "No sales found"
    And the Sales summary should be empty
    When the admin resets the Sales filters
    Then the Sales search box should be empty
    And the Sales table should show, in order:
      | plant      |
      | Peace Lily |
      | Aloe Vera  |
    And the Sales list should be on page 1

  @sales @TC_UI_SALES_004
  Scenario: Enter searches sales by Client username or Admin
    Given the following plants exist:
      | name        | category | price | quantity |
      | Aloe Vera   | Palms    | 7.25  | 10       |
      | Peace Lily  | Palms    | 11.50 | 10       |
      | Bamboo Palm | Palms    | 5.00  | 10       |
    And the following sales exist, oldest first:
      | plant       | quantity | customer |
      | Aloe Vera   | 1        | qa_buyer |
      | Peace Lily  | 1        | qa_other |
      | Bamboo Palm | 1        | Admin    |
    And the admin is logged in to the Admin App
    And the admin opens the Sales page
    When the admin searches Sales for "BuYe" by pressing Enter
    Then the Sales table should show, in order:
      | plant     | customer | admin badge |
      | Aloe Vera | qa_buyer | no          |
    When the admin searches Sales for "aDmIn" by pressing Enter
    Then the Sales table should show, in order:
      | plant       | customer | admin badge |
      | Bamboo Palm | Admin    | yes         |

  @sales @TC_UI_SALES_005
  Scenario: Admin can filter Sales by Admin and Client customer types
    Given the following plants exist:
      | name        | category | price | quantity |
      | Aloe Vera   | Palms    | 7.25  | 10       |
      | Peace Lily  | Palms    | 11.50 | 10       |
      | Bamboo Palm | Palms    | 5.00  | 10       |
    And the following sales exist, oldest first:
      | plant       | quantity | customer |
      | Aloe Vera   | 1        | Admin    |
      | Peace Lily  | 1        | qa_buyer |
      | Bamboo Palm | 1        | qa_other |
    And the admin is logged in to the Admin App
    And the admin opens the Sales page
    Then the Customer type filter should offer:
      | All | Admin | Client |
    When the admin selects the customer type "Admin" without clicking Search
    Then the Sales table should show, in order:
      | plant     | customer | admin badge |
      | Aloe Vera | Admin    | yes         |
    When the admin selects the customer type "Client" without clicking Search
    Then the Sales table should show, in order:
      | plant       | customer | admin badge |
      | Bamboo Palm | qa_other | no          |
      | Peace Lily  | qa_buyer | no          |
    When the admin selects the customer type "All" without clicking Search
    Then the Sales table should show, in order:
      | plant       | customer |
      | Bamboo Palm | qa_other |
      | Peace Lily  | qa_buyer |
      | Aloe Vera   | Admin    |

  @sales @TC_UI_SALES_006
  Scenario: Sold from and Sold to include both Sri Lanka calendar-day boundaries
    Given the following plants exist:
      | name          | category | price | quantity |
      | Aloe Vera     | Palms    | 7.25  | 10       |
      | Bamboo Palm   | Palms    | 5.00  | 10       |
      | Calathea      | Palms    | 9.00  | 10       |
      | Dieffenbachia | Palms    | 8.00  | 10       |
    And the following sales exist, oldest first:
      | sale | plant         | quantity | customer | sold at              |
      | A    | Aloe Vera     | 1        | Admin    | 2026-11-25T18:29:59Z |
      | B    | Bamboo Palm   | 1        | Admin    | 2026-11-25T18:30:00Z |
      | C    | Calathea      | 1        | Admin    | 2026-11-27T18:29:59Z |
      | D    | Dieffenbachia | 1        | Admin    | 2026-11-27T18:30:00Z |
    And the admin is logged in to the Admin App
    And the admin opens the Sales page
    When the admin filters Sales sold from "2026-11-26" to "2026-11-27"
    Then the Sold to field should show no error
    And the Sales table should show, in order:
      | sale | plant       | sold date          |
      | C    | Calathea    | 27 Nov 2026, 23:59 |
      | B    | Bamboo Palm | 26 Nov 2026, 00:00 |
    When the admin changes only Sold to to "2026-11-25" and clicks Search
    Then the Sold to field should show the error '"Sold to" must be on or after "Sold from"'
    And the Sales table should show, in order:
      | sale | plant       |
      | C    | Calathea    |
      | B    | Bamboo Palm |
    And the Sales summary should read "Showing 1–2 of 2 sales"

  @sales @TC_UI_SALES_007
  Scenario: Admin can sort Sales ascending and descending by each supported column
    Given the following plants exist:
      | name        | category | price | quantity |
      | Aloe Vera   | Palms    | 2.00  | 10       |
      | Peace Lily  | Palms    | 7.00  | 10       |
      | ZZ Sprout   | Palms    | 1.00  | 10       |
      | Bamboo Palm | Palms    | 9.00  | 10       |
    And the following sales exist, oldest first:
      | plant       | quantity | customer |
      | Aloe Vera   | 3        | Admin    |
      | Peace Lily  | 2        | Admin    |
      | ZZ Sprout   | 4        | Admin    |
      | Bamboo Palm | 1        | Admin    |
    And the admin is logged in to the Admin App
    And the admin opens the Sales page
    When the admin clicks the "Plant" column header
    Then the Sales table should be sorted by "Plant" ascending, with plants "Aloe Vera, Bamboo Palm, Peace Lily, ZZ Sprout"
    When the admin clicks the "Plant" column header
    Then the Sales table should be sorted by "Plant" descending, with plants "ZZ Sprout, Peace Lily, Bamboo Palm, Aloe Vera"
    When the admin clicks the "Quantity" column header
    Then the Sales table should be sorted by "Quantity" ascending, with plants "Bamboo Palm, Peace Lily, Aloe Vera, ZZ Sprout"
    When the admin clicks the "Quantity" column header
    Then the Sales table should be sorted by "Quantity" descending, with plants "ZZ Sprout, Aloe Vera, Peace Lily, Bamboo Palm"
    When the admin clicks the "Total price" column header
    Then the Sales table should be sorted by "Total price" ascending, with plants "ZZ Sprout, Aloe Vera, Bamboo Palm, Peace Lily"
    When the admin clicks the "Total price" column header
    Then the Sales table should be sorted by "Total price" descending, with plants "Peace Lily, Bamboo Palm, Aloe Vera, ZZ Sprout"
    When the admin clicks the "Sold date" column header
    Then the Sales table should be sorted by "Sold date" ascending, with plants "Aloe Vera, Peace Lily, ZZ Sprout, Bamboo Palm"
    When the admin clicks the "Sold date" column header
    Then the Sales table should be sorted by "Sold date" descending, with plants "Bamboo Palm, ZZ Sprout, Peace Lily, Aloe Vera"
    And the "Customer" column header should have no sort control or arrow
    And the "Actions" column header should have no sort control or arrow
    When the admin clicks the "Customer" and "Actions" column headers
    Then the Sales table order should not have changed

  @sales @TC_UI_SALES_008
  Scenario: Admin can open Sell Plant and see only in-stock plants in alphabetical order
    Given the following plants exist:
      | name        | category | price | quantity |
      | Zebra Plant | Palms    | 6.00  | 3        |
      | Aloe Vera   | Palms    | 7.25  | 2        |
      | Bamboo Palm | Palms    | 5.00  | 0        |
    And the admin is logged in to the Admin App
    And the admin opens the Sales page
    When the admin clicks Sell Plant
    Then the browser should be on "/admin/sales/new"
    And a "Sales" breadcrumb link should be visible
    And the Plant dropdown should show "Select a plant"
    And the Quantity field should be an empty plain text field
    And the Plant dropdown should offer, in order:
      | Aloe Vera (Stock: 2)   |
      | Zebra Plant (Stock: 3) |
    And plant "Bamboo Palm" should not be offered in the Plant dropdown
    When the admin sets the stock of plant "Aloe Vera" to "0" on the Admin Plants page
    And the admin sets the stock of plant "Zebra Plant" to "0" on the Admin Plants page
    And the admin opens the Sell Plant page
    Then the Plant dropdown should offer no plants
    And the Sell Plant page should show the hint "No plants in stock. Go to Plants to add stock."

  @sales @TC_UI_SALES_009
  Scenario: Admin can sell one unit when the selected plant has available stock
    Given the following plants exist:
      | name      | category | price   | quantity |
      | Aloe Vera | Palms    | 1250.00 | 5        |
    And the admin has recorded the number of sales matching "Aloe Vera"
    And the admin is logged in to the Admin App
    And the admin opens the Sell Plant page
    And a slow network holds back the sale request until it is released
    When the admin selects plant "Aloe Vera" and enters quantity "1"
    Then the sale summary should read "Unit price 1,250.00 × 1 = Total 1,250.00"
    When the admin clicks Sell
    Then the Sell button should be disabled while the sale request is pending
    When the held sale request is released
    Then the browser should be on "/admin/sales"
    And the Sales page should show the message "Sale completed successfully"
    And exactly one new "Aloe Vera" sale should be listed, showing quantity "1", total "1,250.00" and the grey Admin badge
    And the Admin Plants page should show stock "4" for plant "Aloe Vera"

  @sales @TC_UI_SALES_010
  Scenario: Admin can sell all available units of a plant and the plant is removed from the dropdown
    Given the following plants exist:
      | name        | category | price | quantity |
      | Bamboo Palm | Palms    | 4.25  | 3        |
    And the admin has recorded the number of sales matching "Bamboo Palm"
    And the admin is logged in to the Admin App
    And the admin opens the Sell Plant page
    When the admin selects plant "Bamboo Palm" and enters quantity "3"
    Then the sale summary should read "Unit price 4.25 × 3 = Total 12.75"
    When the admin clicks Sell
    Then the browser should be on "/admin/sales"
    And the Sales page should show the message "Sale completed successfully"
    And exactly one new "Bamboo Palm" sale should be listed, showing quantity "3", total "12.75" and the grey Admin badge
    And the Admin Plants page should show stock "0" for plant "Bamboo Palm"
    When the admin opens the Sell Plant page
    Then plant "Bamboo Palm" should not be offered in the Plant dropdown

  @sales @TC_UI_SALES_011
  Scenario: Cancel and the Sales breadcrumb exit the unsaved Sell Plant form
    Given the following plants exist:
      | name        | category | price | quantity |
      | Bamboo Palm | Palms    | 5.00  | 6        |
    And the following sales exist, oldest first:
      | plant       | quantity | customer |
      | Bamboo Palm | 1        | Admin    |
    And the admin has recorded the number of sales matching "Bamboo Palm"
    And the admin is logged in to the Admin App
    And the admin opens the Sell Plant page
    When the admin selects plant "Bamboo Palm" and enters quantity "2"
    And the admin clicks Cancel
    Then the browser should be on "/admin/sales"
    And the Sales list should show the recorded number of "Bamboo Palm" sales
    And the Admin Plants page should show stock "5" for plant "Bamboo Palm"
    When the admin opens the Sell Plant page
    And the admin selects plant "Bamboo Palm" and enters quantity "2"
    And the admin clicks the Sales breadcrumb
    Then the browser should be on "/admin/sales"
    And the Sales list should show the recorded number of "Bamboo Palm" sales
    And the Admin Plants page should show stock "5" for plant "Bamboo Palm"

  @sales @TC_UI_SALES_012
  Scenario: Sell Plant rejects a quantity one unit above the current stock
    Given the following plants exist:
      | name      | category | price | quantity |
      | Aloe Vera | Palms    | 7.25  | 6        |
    And the admin has recorded the number of sales matching "Aloe Vera"
    And the admin is logged in to the Admin App
    And the admin opens the Sell Plant page
    When the admin selects plant "Aloe Vera" and enters quantity "6"
    And the admin sells 1 "Aloe Vera" in another browser tab
    Then the sale in the other tab should be completed
    When the admin clicks Sell
    Then the browser should be on "/admin/sales/new"
    And the Quantity field should show the error "Only 5 items available in stock"
    And the Plant dropdown should show "Aloe Vera (Stock: 5)"
    And the sale from the other tab should be the only new "Aloe Vera" sale in the Sales list
    And the Admin Plants page should show stock "5" for plant "Aloe Vera"

  @sales @TC_UI_SALES_013
  Scenario: Admin can dismiss a sale deletion confirmation and keep the sale
    Given the following plants exist:
      | name      | category | price | quantity |
      | Aloe Vera | Palms    | 7.25  | 5        |
    And the following sales exist, oldest first:
      | plant     | quantity | customer |
      | Aloe Vera | 2        | Admin    |
    And the admin is logged in to the Admin App
    And the admin opens the Sales page
    When the admin clicks Delete on sale "Aloe Vera"
    Then the confirmation dialog should ask 'Are you sure you want to delete the sale of 2 × "Aloe Vera" to Admin? The quantity will be returned to stock.'
    And the confirmation dialog should offer "Cancel" and "Delete"
    When the admin cancels the confirmation
    Then the confirmation dialog should be closed
    And sale "Aloe Vera" should still be listed
    When the admin reloads the Sales page
    Then sale "Aloe Vera" should still be listed
    And the Admin Plants page should show stock "3" for plant "Aloe Vera"

  @sales @TC_UI_SALES_014
  Scenario: Admin can confirm sale deletion and restore the sold quantity to stock
    Given the following plants exist:
      | name       | category | price | quantity |
      | Aloe Vera  | Palms    | 7.25  | 5        |
      | Peace Lily | Palms    | 11.50 | 20       |
    And the following sales exist, oldest first:
      | plant     | quantity | customer |
      | Aloe Vera | 2        | Admin    |
    And 10 Admin sales of one "Peace Lily" each exist, numbered from #1 as the oldest
    And the admin is logged in to the Admin App
    And the admin opens the Sales page
    When the admin clicks "2" in the Sales pagination
    Then the Sales table should show only sale "Aloe Vera"
    When the admin clicks Delete on sale "Aloe Vera"
    Then the confirmation dialog should ask 'Are you sure you want to delete the sale of 2 × "Aloe Vera" to Admin? The quantity will be returned to stock.'
    When the admin confirms the deletion
    Then the Sales page should show the message "Sale deleted successfully"
    And the Sales list should be on page 1
    And the Sales table should show sales #10 down to #1
    And the Sales summary should read "Showing 1–10 of 10 sales"
    And the Sales pagination should be hidden
    And the Admin Plants page should show stock "5" for plant "Aloe Vera"

  @sales @TC_UI_SALES_015
  Scenario: Guest is redirected to Admin login when opening Sales directly
    Given a guest with no Admin or Client login
    When the guest opens "/admin/sales" directly
    Then the browser should be redirected to "/admin/login"
    And the Admin Login page should show the heading "Admin Login"
    And the browser tab title should be "Admin Login | QA Training App"
    And no Sales data or actions should be shown
