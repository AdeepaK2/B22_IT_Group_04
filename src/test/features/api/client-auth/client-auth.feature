# Area: REG – Client Registration & Login (owner: Dinusha, 225034T) – SRS 7.1, 7.2
# API test cases TC_API_REG_001 – TC_API_REG_015 (ITQA.xlsx, sheet "Dinusha-API").
# Every scenario isolates and removes its own test Client accounts (see support/client-auth/hooks.ts).

@client-auth
Feature: Client Registration API
  As a Guest, I register a Client account through the Client Public API,
  so that I can log in to the Client App with validated, unique credentials.

  @TC_API_REG_001 @known-bug @BUG-008
  Scenario: Guest can register a new Client account via API when all valid fields are sent
    When a guest registers via API with:
      | fullName               | email                          | username    | password    | confirmPassword |
      | Senuri Kavindya Perera | senuri.perera.2003@example.com | senuri_2003 | Senuri2003# | Senuri2003#     |
    Then the response status code should be 201
    And the response content type should be "application/json"
    And the response should be successful with message "Registration successful. Please log in."
    And the registered client response should have username "senuri_2003", email "senuri.perera.2003@example.com", role "CLIENT", and status "ACTIVE"
    When the client logs in via API with username "senuri_2003" and password "Senuri2003#"
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the client login response should contain a valid token

  @TC_API_REG_002
  Scenario: API trims leading and trailing spaces from Full Name, Email, and Username while preserving Password spaces
    When a guest registers via API with:
      | fullName           | email                         | username          | password        | confirmPassword |
      | " Dinusha Herath " | " dinusha.space@example.com " | " dinusha_space " | " TestPass123 " | " TestPass123 " |
    Then the response status code should be 201
    And the response content type should be "application/json"
    And the response should be successful with message "Registration successful. Please log in."
    And the registered client response should have full name "Dinusha Herath", email "dinusha.space@example.com", and username "dinusha_space"

  @TC_API_REG_003
  Scenario: API rejects registration when Full Name is empty
    When a guest registers via API with:
      | fullName | email                             | username     | password     | confirmPassword |
      |          | thisara.fernando.2003@example.com | thisara_2003 | Thisara2003# | Thisara2003#    |
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "fullName" should be "Full name is required"
    And no client account matching "thisara_2003" should exist

  @TC_API_REG_004
  Scenario: API rejects registration when Full Name has 1 character or 51 characters
    When a guest submits invalid registration payloads expecting error on "fullName" with message "Full name must be between 2 and 50 characters":
      | fullName                                            | email                    | username     | password     | confirmPassword |
      | I                                                   | rakith.2004@example.com  | rakith_2004  | Rakith2004#  | Rakith2004#     |
      | Senuri Kavindya Perera Wijesinghe Jayawardena ABCDE | sasmika.2004@example.com | sasmika_2004 | Sasmika2004# | Sasmika2004#    |
    Then all submitted invalid registrations should have been rejected with status 400
    And no client account matching "rakith_2004" should exist
    And no client account matching "sasmika_2004" should exist

  @TC_API_REG_05
  Scenario: API accepts registration when Full Name has exactly 3 characters
    When a guest registers via API with:
      | fullName | email                    | username     | password     | confirmPassword |
      | Din      | kavindu.2004@example.com | kavindu_2004 | Kavindu2004# | Kavindu2004#    |
    Then the response status code should be 201
    And the response content type should be "application/json"
    And the response should be successful with message "Registration successful. Please log in."
    And the registered client response should have full name "Din", email "kavindu.2004@example.com", and username "kavindu_2004"

  @TC_API_REG_006
  Scenario: API rejects registration when Email exceeds 100 characters
    When a guest registers via API with:
      | fullName        | email                                                                                                 | username      | password    | confirmPassword |
      | Senuri Kavindya | aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa@example.com | senuri_len101 | Senuri2003# | Senuri2003#     |
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "email" should be "Email must not exceed 100 characters"
    And no client account matching "senuri_len101" should exist

  @TC_API_REG_007
  Scenario: API rejects registration when Email format is invalid
    When a guest submits invalid registration payloads expecting error on "email" with message "Please enter a valid email address":
      | fullName             | email            | username     | password     | confirmPassword |
      | Imashi Rathnayake    | imashi           | imashi_2003  | Imashi2003#  | Imashi2003#     |
      | Sanduni Samarasinghe | sanduni@domain.c | sanduni_2003 | Sanduni2003# | Sanduni2003#    |
    Then all submitted invalid registrations should have been rejected with status 400
    And no client account matching "imashi_2003" should exist
    And no client account matching "sanduni_2003" should exist

  @TC_API_REG_008
  Scenario: API returns 409 Conflict when registering with an existing Email in a different letter case
    Given a registered client account "dinusha_existing" exists with email "Dinusha@example.com" and status "ACTIVE"
    When a guest registers via API with:
      | fullName                  | email               | username   | password   | confirmPassword |
      | Akash Dilshan Abeywardena | dinusha@example.com | akash_2003 | Akash2003# | Akash2003#      |
    Then the response status code should be 409
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "email" should be "Email is already registered"
    And exactly 1 client account matching "dinusha@example.com" should exist with username "dinusha_existing"

  @TC_API_REG_009
  Scenario: API rejects registration when Username is outside 4-to-20 characters
    When a guest submits invalid registration payloads expecting error on "username" with message "Username must be between 4 and 20 characters":
      | fullName         | email                   | username              | password    | confirmPassword |
      | Sithum Pasindu   | sithum.2003@example.com | sit                   | Sithum2003# | Sithum2003#     |
      | Minoli Ekanayake | minoli.2003@example.com | minoli_ekanayake_2003 | Minoli2003# | Minoli2003#     |
    Then all submitted invalid registrations should have been rejected with status 400

  @TC_API_REG_010
  Scenario: API returns 409 Conflict when registering with an existing Username
    Given a registered client account "thisara_2003" exists with email "thisara.existing@example.com" and status "ACTIVE"
    When a guest registers via API with:
      | fullName        | email               | username     | password     | confirmPassword |
      | Thejani Navodya | thejani@example.com | thisara_2003 | Thejani2003# | Thejani2003#    |
    Then the response status code should be 409
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "username" should be "Username is already taken"

  @TC_API_REG_011
  Scenario: API rejects registration when Password is outside 8-to-20 characters
    When a guest submits invalid registration payloads expecting error on "password" with message "Password must be between 8 and 20 characters":
      | fullName       | email                    | username     | password              | confirmPassword       |
      | Methuli Senara | methuli.2003@example.com | methuli_2003 | Abc1234               | Abc1234               |
      | Yeshan Gihan   | yeshan.2003@example.com  | yeshan_2003  | Abcdefghijk1234567890 | Abcdefghijk1234567890 |
    Then all submitted invalid registrations should have been rejected with status 400

  @TC_API_REG_012
  Scenario: API rejects registration when Password does not meet required format
    When a guest submits invalid registration payloads expecting error on "password" with message "Password must contain at least one uppercase letter, one lowercase letter and one number":
      | fullName       | email                  | username   | password    | confirmPassword |
      | Dinusha Herath | dinusha.c1@example.com | dinusha_c1 | dinusha123  | dinusha123      |
      | Dinusha Herath | dinusha.c2@example.com | dinusha_c2 | DINUSHA123  | DINUSHA123      |
      | Dinusha Herath | dinusha.c3@example.com | dinusha_c3 | DinushaPass | DinushaPass     |
    Then all submitted invalid registrations should have been rejected with status 400

  @TC_API_REG_013
  Scenario: API rejects registration when Confirm Password does not match Password
    When a guest registers via API with:
      | fullName           | email              | username    | password      | confirmPassword |
      | Sanuli Edirisinghe | sanuli@example.com | sanuli_2003 | SanuliPass123 | SanuliPass456   |
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "confirmPassword" should be "Passwords do not match"

  @TC_API_REG_014
  Scenario: API enforces CLIENT role and blocks privilege escalation when role ADMIN is injected
    When a guest registers via API with injected role "ADMIN" and:
      | fullName        | email                   | username    | password    | confirmPassword |
      | Kavish Liyanage | kavish.role@example.com | kavish_2003 | Kavish2003# | Kavish2003#     |
    Then the response status code should be 201
    And the response content type should be "application/json"
    And the response should be successful with message "Registration successful. Please log in."
    And the registered client response should have role "CLIENT"

  @TC_API_REG_015
  Scenario: Client Public API ignores invalid or expired Bearer token on registration and processes request as Guest
    When a guest registers via API with Bearer token "invalid_or_expired_token_123" and:
      | fullName     | email                   | username    | password     | confirmPassword |
      | Nimal Perera | nimal.token@example.com | nimal_token | NimalPass123 | NimalPass123    |
    Then the response status code should be 201
    And the response content type should be "application/json"
    And the response should be successful with message "Registration successful. Please log in."
    And the registered client response should have username "nimal_token" and role "CLIENT"
