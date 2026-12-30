# Area: REG – Client Registration & Login (owner: Dinusha, 225034T) – SRS 7.1, 7.2
# UI test cases TC_UI_REG_01 – TC_UI_REG_15 (ITQA.xlsx, sheet "Dinusha-UI").
# Every scenario runs as a Guest and removes any test Client accounts it creates (see support/client-auth/hooks.ts).

@client-auth
Feature: Client Registration UI
  As a Guest, I register for a Client account using the Client App Registration page,
  so that all field validations are enforced and I am directed to log in after registration.

  Background:
    Given a guest with no Admin or Client login

  @TC_UI_REG_01
  Scenario: Guest navigates to the Client Registration page through the Register link
    Given the guest is on the Client App home page
    When the guest clicks the Register link in the Client header
    Then the browser should be on "/client/register"
    And the Client Registration page should be displayed

  @TC_UI_REG_02
  Scenario: Display all mandatory registration fields and the Login navigation link
    When the guest opens the Client Registration page
    Then all five mandatory registration fields should be displayed
    And the "Already have an account? Log in" link should be displayed

  @TC_UI_REG_03
  Scenario: Reject registration when Full Name is left empty
    Given the guest opens the Client Registration page
    When the guest submits the registration form expecting validation error with:
      | fullName | email                 | username  | password    | confirmPassword |
      |          | dinusha01@example.com | dinusha01 | TestPass123 | TestPass123     |
    Then the browser should be on "/client/register"
    And the registration error for "fullName" should be "Full name is required"

  @TC_UI_REG_04
  Scenario: Reject registration when Full Name has 1 character
    Given the guest opens the Client Registration page
    When the guest submits the registration form expecting validation error with:
      | fullName | email                 | username  | password    | confirmPassword |
      | D        | dinusha01@example.com | dinusha01 | TestPass123 | TestPass123     |
    Then the browser should be on "/client/register"
    And the registration error for "fullName" should be "Full name must be between 2 and 50 characters" in red

  @TC_UI_REG_05
  Scenario: Reject registration when Full Name exceeds 50 characters
    Given the guest opens the Client Registration page
    When the guest submits the registration form expecting validation error with:
      | fullName                                            | email                 | username  | password    | confirmPassword |
      | Senuri Kavindya Perera Wijesinghe Jayawardena ABCDE | dinusha01@example.com | dinusha01 | TestPass123 | TestPass123     |
    Then the browser should be on "/client/register"
    And the registration error for "fullName" should be "Full name must be between 2 and 50 characters" in red

  @TC_UI_REG_06
  Scenario: Reject registration when Email is left empty
    Given the guest opens the Client Registration page
    When the guest submits the registration form expecting validation error with:
      | fullName        | email | username  | password    | confirmPassword |
      | Senuri Kavindya |       | dinusha01 | TestPass123 | TestPass123     |
    Then the browser should be on "/client/register"
    And the registration error for "email" should be "Email is required"

  @TC_UI_REG_07
  Scenario: Reject registration when Email format is invalid
    Given the guest opens the Client Registration page
    When the guest submits the registration form expecting validation error with:
      | fullName        | email               | username  | password    | confirmPassword |
      | Senuri Kavindya | dinusha01@example.c | dinusha01 | TestPass123 | TestPass123     |
    Then the browser should be on "/client/register"
    And the registration error for "email" should be "Please enter a valid email address"

  @TC_UI_REG_08
  Scenario: Reject registration with an existing Email regardless of letter casing
    Given a registered client account "dinusha_ui_existing" exists with email "Dinusha@example.com" and status "ACTIVE"
    And the guest opens the Client Registration page
    When the guest submits the registration form to the server with:
      | fullName                  | email               | username   | password   | confirmPassword |
      | Akash Dilshan Abeywardena | dinusha@example.com | akash_2003 | Akash2003# | Akash2003#      |
    Then the browser should be on "/client/register"
    And the registration error for "email" should be "Email is already registered"
    And no client account matching "akash_2003" should exist

  @TC_UI_REG_09
  Scenario: Reject registration when Username is left empty
    Given the guest opens the Client Registration page
    When the guest submits the registration form expecting validation error with:
      | fullName        | email                 | username | password    | confirmPassword |
      | Senuri Kavindya | dinusha01@example.com |          | TestPass123 | TestPass123     |
    Then the browser should be on "/client/register"
    And the registration error for "username" should be "Username is required"

  @TC_UI_REG_10
  Scenario: Reject registration when Username has 3 characters
    Given the guest opens the Client Registration page
    When the guest submits the registration form expecting validation error with:
      | fullName        | email                 | username | password    | confirmPassword |
      | Senuri Kavindya | dinusha01@example.com | Din      | TestPass123 | TestPass123     |
    Then the browser should be on "/client/register"
    And the registration error for "username" should be "Username must be between 4 and 20 characters"

  @TC_UI_REG_11
  Scenario: Reject registration when Username has 21 characters
    Given the guest opens the Client Registration page
    When the guest submits the registration form expecting validation error with:
      | fullName        | email                 | username              | password    | confirmPassword |
      | Senuri Kavindya | dinusha01@example.com | Dinuuuuuuuuuuuuuuusha | TestPass123 | TestPass123     |
    Then the browser should be on "/client/register"
    And the registration error for "username" should be "Username must be between 4 and 20 characters"

  @TC_UI_REG_12
  Scenario: Reject registration when Password is left empty
    Given the guest opens the Client Registration page
    When the guest submits the registration form expecting validation error with:
      | fullName        | email                 | username   | password | confirmPassword |
      | Senuri Kavindya | dinusha01@example.com | akash_2003 |          | TestPass123     |
    Then the browser should be on "/client/register"
    And the registration error for "password" should be "Password is required"

  @TC_UI_REG_13
  Scenario: Reject registration when Confirm Password does not match Password
    Given the guest opens the Client Registration page
    When the guest submits the registration form expecting validation error with:
      | fullName        | email                 | username  | password    | confirmPassword |
      | Senuri Kavindya | dinusha01@example.com | dinusha01 | TestPass123 | TestPass456     |
    Then the browser should be on "/client/register"
    And the registration error for "confirmPassword" should be "Passwords do not match"

  @TC_UI_REG_14
  Scenario: Successful registration redirects to Client Login without logging in automatically
    Given the guest opens the Client Registration page
    When the guest submits the registration form to the server with:
      | fullName       | email                    | username         | password    | confirmPassword |
      | Dinusha Sample | dinusha.reg.2026@example.com | dinusha_reg_2026 | Dinusha2026 | Dinusha2026     |
    Then the browser should be redirected to "/client/login"
    And the Client Login alert should display "Registration successful. Please log in."
    And the Client Login form should be displayed without an active Client session

  @TC_UI_REG_15
  Scenario: Registration trims leading and trailing spaces from Full Name, Email, and Username before validation
    Given the guest opens the Client Registration page
    When the guest submits the registration form to the server with:
      | fullName           | email                         | username          | password    | confirmPassword |
      | " Dinusha Herath " | " dinusha.space@example.com " | " dinusha_space " | TestPass123 | TestPass123     |
    Then the browser should be redirected to "/client/login"
    And the Client Login alert should display "Registration successful. Please log in."
    And the saved client account "dinusha_space" should have full name "Dinusha Herath" and email "dinusha.space@example.com"
    When the guest logs in on the Client Login page with username "dinusha_space" and password "TestPass123"
    Then the browser should be redirected to "/client/plants"
    And the Client header should display username "dinusha_space"
