@admin
Feature: Admin Access, Dashboard and User Management API

  @TC_API_ADM_001
  Scenario: Reject unauthenticated request to Admin Dashboard API with 401 Unauthorized
    When an unauthenticated request is sent to the Admin Dashboard API
    Then the response content type should be "application/json"
    And the response status code should be 401
    And the response should fail with message "Authentication required"

  @TC_API_ADM_002
  Scenario: Reject malformed Bearer token on Admin Users API with 401 Unauthorized
    When a request is sent to the Admin Users API with Bearer token "invalid.jwt.token.value"
    Then the response content type should be "application/json"
    And the response status code should be 401
    And the response should fail with message "Invalid or expired token"

  @TC_API_ADM_003
  Scenario: Reject Client token with 403 Forbidden on Admin Dashboard and User Management APIs
    Given the client is authenticated with the API
    When the client requests the Admin Dashboard API
    Then the response content type should be "application/json"
    And the response status code should be 403
    And the response should fail with message "You do not have permission to access this resource"
    When the client requests the Admin Users API
    Then the response content type should be "application/json"
    And the response status code should be 403
    And the response should fail with message "You do not have permission to access this resource"

  @TC_API_ADM_004 @cleanData
  Scenario: Return accurate Admin Dashboard summary counts matching underlying lists
    Given the admin is authenticated with the API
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
      | username       | status   |
      | adm_dash_act_1 | ACTIVE   |
      | adm_dash_act_2 | ACTIVE   |
      | adm_dash_inact | INACTIVE |
    When the admin requests the Admin Dashboard API
    Then the response content type should be "application/json"
    And the response status code should be 200
    And the dashboard summary should show 2 main categories and 3 sub-categories
    And the dashboard summary should show 4 total plants and 2 low-stock plants
    And the dashboard summary should show 2 total sales and revenue 125
    And the dashboard summary counts should match the underlying Admin list APIs and exclude admin accounts

  @TC_API_ADM_005
  Scenario: Return only Client accounts sorted by Registered Date descending by default
    Given the admin is authenticated with the API
    And the following dedicated client users exist:
      | username   | status |
      | client_old | ACTIVE |
      | client_mid | ACTIVE |
      | client_new | ACTIVE |
    When the admin requests the Admin Users API with default parameters
    Then the response content type should be "application/json"
    And the response status code should be 200
    And the user list response should use default page 1 and size 10
    And the admin account "admin" should not appear in the user list
    And every user in the list should have valid Client fields and a UTC registeredAt timestamp
    And the user list should be sorted by registeredAt descending
    And the full Admin Users list should order "client_new", "client_mid", "client_old" in that relative order

  @TC_API_ADM_006
  Scenario: Support case-insensitive partial search by username or email and treat % literally
    Given the admin is authenticated with the API
    And the following dedicated client users exist:
      | username     | email                    | status |
      | kamal_perera | kamal@store.lk           | ACTIVE |
      | nimal_silva  | nimal.perera@domain.com  | ACTIVE |
    When the admin searches the Admin Users API for "PERERA"
    Then the response content type should be "application/json"
    And the response status code should be 200
    And the user list response should include usernames "kamal_perera" and "nimal_silva"
    When the admin searches the Admin Users API for "%"
    Then the response content type should be "application/json"
    And the response status code should be 200
    And the user list response should be empty with 0 total elements

  @TC_API_ADM_007
  Scenario: Filter Admin Users API by status and sort by username ascending
    Given the admin is authenticated with the API
    And the following dedicated client users exist:
      | username   | status   |
      | zara_01    | ACTIVE   |
      | amali_01   | ACTIVE   |
      | kasun_02   | INACTIVE |
      | bimsara_02 | INACTIVE |
    When the admin lists users via API with status "ACTIVE" sorted by "username" "asc"
    Then the response content type should be "application/json"
    And the response status code should be 200
    And every returned user should have status "ACTIVE"
    And the returned users should be sorted by username ascending
    And the returned users should include "amali_01" before "zara_01" and exclude "kasun_02" and "bimsara_02"
    When the admin lists users via API with status "INACTIVE" sorted by "username" "asc"
    Then the response content type should be "application/json"
    And the response status code should be 200
    And every returned user should have status "INACTIVE"
    And the returned users should be sorted by username ascending
    And the returned users should include "bimsara_02" before "kasun_02" and exclude "amali_01" and "zara_01"

  @TC_API_ADM_008
  Scenario: Reject invalid pagination and sort parameters on Admin Users API with 400 Bad Request
    Given the admin is authenticated with the API
    Then querying the Admin Users API with invalid parameters should return 400 with exact errors:
      | param   | value    | match    | expectedMessage                        |
      | page    | 0        | exact    | Page must be 1 or greater              |
      | size    | 0        | exact    | Size must be between 1 and 100         |
      | size    | 101      | exact    | Size must be between 1 and 100         |
      | sortBy  | email    | contains | Invalid sortBy value. Allowed:         |
      | sortDir | sideways | exact    | Invalid sortDir value. Allowed: asc, desc |

  @TC_API_ADM_009
  Scenario: Deactivate an Active Client user and immediately invalidate their existing Client token
    Given the admin is authenticated with the API
    And dedicated client user "dinusha_01" exists with status "ACTIVE"
    And dedicated client "dinusha_01" has obtained a valid API token
    When the admin deactivates client user "dinusha_01" via API
    Then the response content type should be "application/json"
    And the response status code should be 200
    And the response should be successful with message "User deactivated successfully."
    And client user "dinusha_01" should have status "INACTIVE" via API
    When the saved client token calls the Client Purchases API
    Then the response content type should be "application/json"
    And the response status code should be 401
    And the response should fail with message "Your account is inactive. Please contact support."

  @TC_API_ADM_010
  Scenario: Reject deactivating a Client user who is already Inactive with 409 Conflict
    Given the admin is authenticated with the API
    And dedicated client user "dinusha_01" exists with status "INACTIVE"
    When the admin deactivates client user "dinusha_01" via API
    Then the response content type should be "application/json"
    And the response status code should be 409
    And the response should fail with message "User is already inactive"
    And client user "dinusha_01" should have status "INACTIVE" via API

  @TC_API_ADM_011
  Scenario: Activate an Inactive Client user while pre-deactivation tokens remain invalid
    Given the admin is authenticated with the API
    And dedicated client user "dinusha_01" exists with status "ACTIVE"
    And dedicated client "dinusha_01" has obtained a valid API token
    And the admin has deactivated client user "dinusha_01" via API
    When the admin activates client user "dinusha_01" via API
    Then the response content type should be "application/json"
    And the response status code should be 200
    And the response should be successful with message "User activated successfully."
    And client user "dinusha_01" should have status "ACTIVE" via API
    When the saved client token calls the Client Purchases API
    Then the response content type should be "application/json"
    And the response status code should be 401
    And the response should fail with message "Invalid or expired token"

  @TC_API_ADM_012
  Scenario: Reject activating a Client user who is already Active with 409 Conflict
    Given the admin is authenticated with the API
    When the admin activates client user "user" via API
    Then the response content type should be "application/json"
    And the response status code should be 409
    And the response should fail with message "User is already active"
    And client user "user" should have status "ACTIVE" via API

  @TC_API_ADM_013
  Scenario: Reject activating or deactivating an Admin account with 404 User not found
    Given the admin is authenticated with the API
    When the admin sends a deactivate request for user ID 1
    Then the response content type should be "application/json"
    And the response status code should be 404
    And the response should fail with message "User not found"
    When the admin sends an activate request for user ID 1
    Then the response content type should be "application/json"
    And the response status code should be 404
    And the response should fail with message "User not found"

  @TC_API_ADM_014
  Scenario: Reject activate and deactivate requests for a non-existent User ID with 404
    Given the admin is authenticated with the API
    When the admin sends a deactivate request for user ID 99999
    Then the response content type should be "application/json"
    And the response status code should be 404
    And the response should fail with message "User not found"
    When the admin sends an activate request for user ID 99999
    Then the response content type should be "application/json"
    And the response status code should be 404
    And the response should fail with message "User not found"

  @TC_API_ADM_015
  Scenario: Reject unsupported DELETE and PUT operations on User Management API
    Given the admin is authenticated with the API
    And the current details of client user "user" are recorded
    When the admin sends a DELETE request for client user "user"
    Then the response status code should be 404 or 405 and fail
    When the admin sends a PUT update request for client user "user"
    Then the response status code should be 404 or 405 and fail
    And client user "user" should retain the recorded details via API
