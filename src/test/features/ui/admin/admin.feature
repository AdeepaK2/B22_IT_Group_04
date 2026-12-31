@admin
Feature: Admin Access, Dashboard and User Management UI

  @TC_UI_ADMIN_01
  Scenario: Redirect unauthenticated visitor from Admin Dashboard to Admin Login
    Given a guest with no Admin or Client login
    When the guest opens "/admin/dashboard" directly
    Then the browser should be redirected to "/admin/login"
    And the Admin Login heading should be displayed and Dashboard content should be absent

  @TC_UI_ADMIN_02
  Scenario: Display Admin Dashboard summary cards and highlight active Dashboard menu
    Given the admin is logged in to the Admin App
    When the admin visits the Admin Dashboard
    Then "Dashboard" should be highlighted in the left navigation
    And the Dashboard summary cards should display Categories, Plants, Sales with 2-decimal revenue, and Client Users metrics

  @TC_UI_ADMIN_03 @cleanData
  Scenario: Match Admin Dashboard summary counts with list pages and exclude Admin accounts
    Given the admin is logged in to the Admin App
    And the following categories exist:
      | name     | parent  |
      | Indoor   |         |
      | Outdoor  |         |
      | Cactus   | Indoor  |
      | Ferns    | Indoor  |
      | Palms    | Outdoor |
    And the following plants exist:
      | name          | category | price | quantity |
      | Zero Aloe     | Cactus   | 20.00 | 0        |
      | Low Fern      | Ferns    | 15.00 | 4        |
      | Healthy Palm  | Palms    | 50.00 | 7        |
      | Tall Monstera | Cactus   | 25.00 | 11       |
    And the following sales exist, oldest first:
      | sale | plant         | quantity | customer |
      | S1   | Healthy Palm  | 2        | Admin    |
      | S2   | Tall Monstera | 1        | Admin    |
    And the following dedicated client users exist:
      | username         | status   |
      | adm_ui_dash_act  | ACTIVE   |
      | adm_ui_dash_inact | INACTIVE |
    When the admin visits the Admin Dashboard
    Then the Dashboard should display 2 main categories and 3 sub-categories
    And the Dashboard should display 4 total plants and 2 low-stock plants
    And the Dashboard should display 2 total sales and total revenue "125.00"
    And the Dashboard counts should match the Categories, Plants, Sales, and Users list pages excluding Admin accounts

  @TC_UI_ADMIN_04
  Scenario: Open Categories list page from the "View categories" Dashboard link
    Given the admin is logged in to the Admin App
    And the admin is on the Dashboard
    When the admin clicks the "View categories" Dashboard link
    Then the browser should be on "/admin/categories"
    And the Admin page heading should be "Categories"

  @TC_UI_ADMIN_05
  Scenario: Open Plants list page from the "View plants" Dashboard link
    Given the admin is logged in to the Admin App
    And the admin is on the Dashboard
    When the admin clicks the "View plants" Dashboard link
    Then the browser should be on "/admin/plants"
    And the Admin page heading should be "Plants"

  @TC_UI_ADMIN_06
  Scenario: Open Sales list page from the "View sales" Dashboard link
    Given the admin is logged in to the Admin App
    And the admin is on the Dashboard
    When the admin clicks the "View sales" Dashboard link
    Then the browser should be on "/admin/sales"
    And the Admin page heading should be "Sales"

  @TC_UI_ADMIN_07 @known-bug @BUG-004
  Scenario: Open Users list page from the "View users" Dashboard link
    Given the admin is logged in to the Admin App
    And the admin is on the Dashboard
    When the admin clicks the "View users" Dashboard link
    Then the browser should be on "/admin/users"
    And the Admin page heading should be "Users"

  @TC_UI_ADMIN_08
  Scenario: Default sorting and manual sorting by Username and Registered Date on User Management page
    Given the admin is logged in to the Admin App
    And the following dedicated client users exist:
      | username   | status |
      | client_old | ACTIVE |
      | client_mid | ACTIVE |
      | client_new | ACTIVE |
    When the admin opens the Users Management page
    Then the users table should be sorted by "Registered Date" descending
    When the admin sorts the users table by "Username"
    Then the users table should be sorted by "Username" ascending
    When the admin sorts the users table by "Username"
    Then the users table should be sorted by "Username" descending
    When the admin sorts the users table by "Registered Date"
    Then the users table should be sorted by "Registered Date" ascending
    When the admin sorts the users table by "Registered Date"
    Then the users table should be sorted by "Registered Date" descending

  @TC_UI_ADMIN_09
  Scenario: Partial case-insensitive search by Username and Email on User Management page
    Given the admin is logged in to the Admin App
    And the following dedicated client users exist:
      | username   | email               | status |
      | Lasitha_01 | lasitha@example.com | ACTIVE |
    And the admin opens the Users Management page
    When the admin searches users for "LASI"
    Then user "Lasitha_01" should be visible in the users table
    When the admin resets user filters and searches users for "@EXAMPLE"
    Then user "Lasitha_01" should be visible in the users table

  @TC_UI_ADMIN_10
  Scenario: Display "No users found" when no Client accounts match search
    Given the admin is logged in to the Admin App
    And the admin opens the Users Management page
    When the admin searches users for "nonexistent_user"
    Then the users table should show the empty state message "No users found"

  @TC_UI_ADMIN_11
  Scenario: Filter users by All, Active, and Inactive statuses on User Management page
    Given the admin is logged in to the Admin App
    And the following dedicated client users exist:
      | username         | status   |
      | adm_filter_act   | ACTIVE   |
      | adm_filter_inact | INACTIVE |
    When the admin opens the Users Management page
    Then the user status filter should default to "ALL"
    When the admin filters users by status "ACTIVE"
    Then every visible user in the users table should have status badge "Active"
    When the admin filters users by status "INACTIVE"
    Then every visible user in the users table should have status badge "Inactive"

  @TC_UI_ADMIN_12
  Scenario: Deactivate an Active Client user with confirmation prompt
    Given the admin is logged in to the Admin App
    And dedicated client user "manuja01" exists with status "ACTIVE"
    And the admin opens the Users Management page
    And the admin searches users for "manuja01"
    When the admin clicks Deactivate for user "manuja01"
    Then the user confirmation dialog should ask "Are you sure you want to deactivate manuja01?"
    When the admin confirms user deactivation
    Then the Users page alert should display "User deactivated successfully."
    And user "manuja01" should show a grey "Inactive" badge and an "Activate" button

  # Known bug: Cancel deactivates the user anyway (SRS 6.6.2).
  @TC_UI_ADMIN_13 @known-bug
  Scenario: Cancel Client user deactivation prompt without changing status
    Given the admin is logged in to the Admin App
    And dedicated client user "manuja01" exists with status "ACTIVE"
    And the admin opens the Users Management page
    And the admin searches users for "manuja01"
    When the admin clicks Deactivate for user "manuja01"
    Then the user confirmation dialog should ask "Are you sure you want to deactivate manuja01?"
    When the admin cancels user deactivation
    Then the user confirmation dialog should be closed
    And after reloading the Users Management page, user "manuja01" should remain active with a green "Active" badge and a "Deactivate" button

  @TC_UI_ADMIN_14
  Scenario: Activate an Inactive Client user without confirmation prompt
    Given the admin is logged in to the Admin App
    And dedicated client user "lasitha01" exists with status "INACTIVE"
    And the admin opens the Users Management page
    And the admin searches users for "lasitha01"
    When the admin clicks Activate for user "lasitha01"
    Then no user confirmation dialog should be visible
    And the Users page alert should display "User activated successfully."
    And user "lasitha01" should show a green "Active" badge and a "Deactivate" button

  @TC_UI_ADMIN_15
  Scenario: Show rejection alert when deactivating an already Inactive user from a stale page
    Given the admin is logged in to the Admin App
    And dedicated client user "manuja01" exists with status "ACTIVE"
    And the admin opens the Users Management page
    And the admin searches users for "manuja01"
    And user "manuja01" is deactivated in the background via API
    When the admin clicks Deactivate for user "manuja01"
    Then the user confirmation dialog should ask "Are you sure you want to deactivate manuja01?"
    When the admin confirms user deactivation
    Then the Users page alert should display "User is already inactive"

  @TC_UI_ADMIN_16
  Scenario: Terminate logged-in Client App session when Admin deactivates the Client
    Given the admin is logged in to the Admin App
    And dedicated client user "kasun01" exists with status "ACTIVE"
    And dedicated client "kasun01" has an active Client App browser session
    And the admin opens the Users Management page
    And the admin searches users for "kasun01"
    When the admin clicks Deactivate for user "kasun01"
    And the admin confirms user deactivation
    And the Client navigates to "/client/purchases"
    Then the browser should be redirected to "/client/login"
    And the Client Login alert should display "Your account is inactive. Please contact support."
