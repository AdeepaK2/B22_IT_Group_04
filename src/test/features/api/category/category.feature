# Area: CAT – Category Management (owner: Adeepa, 224110P) – SRS 6.3
# API test cases TC_API_CAT_001 – TC_API_CAT_015 (ITQA.xlsx, sheet "Adeepa-API").
# Every scenario starts with no categories or plants (see support/category/hooks.ts).

Feature: Category Management API
  As an Admin, I manage plant categories through the Admin API,
  so that the catalog stays organised into main categories and sub-categories.

  Background:
    Given the admin is authenticated with the API

  @category @TC_API_CAT_001
  Scenario: Admin can create a main category via API when a 4-character name is sent with parentId null
    When the admin creates a category named "Rose" with no parent
    Then the response status code should be 201
    And the response content type should be "application/json"
    And the response should be successful with message "Category created successfully"
    And the returned category should have name "Rose" and no parent
    And the saved category should have name "Rose" and no parent

  @category @TC_API_CAT_002
  Scenario: Admin can create a sub-category via API when a 9-character name is sent with the ID of a main category
    Given the following categories exist:
      | name   | parent |
      | Indoor |        |
    When the admin creates a category named "Bromeliad" under "Indoor"
    Then the response status code should be 201
    And the response content type should be "application/json"
    And the response should be successful with message "Category created successfully"
    And the returned category should have name "Bromeliad" and parent "Indoor"
    And the saved category should have name "Bromeliad" and parent "Indoor"

  @category @TC_API_CAT_003
  Scenario: Admin cannot create a category via API when the name has 2 characters
    When the admin creates a category named "Ab" with no parent
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "name" should be "Category name must be between 3 and 10 characters"
    And no category named "Ab" should exist

  @category @TC_API_CAT_004
  Scenario: Admin cannot create a category via API when the name has 11 characters
    When the admin creates a category named "Bonsaiplant" with no parent
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "name" should be "Category name must be between 3 and 10 characters"
    And no category named "Bonsaiplant" should exist

  @category @TC_API_CAT_005
  Scenario: Admin can create a category via API when a 10-character name is sent with leading and trailing spaces
    When the admin creates a category named "   Evergreens   " with no parent
    Then the response status code should be 201
    And the response content type should be "application/json"
    And the response should be successful with message "Category created successfully"
    And the returned category should have name "Evergreens" and no parent
    And the saved category should have name "Evergreens" and no parent

  @category @TC_API_CAT_006
  Scenario: Admin cannot create a main category via API when the same name already exists as a main category in a different letter case
    Given the following categories exist:
      | name   | parent |
      | Indoor |        |
    When the admin creates a category named "indoor" with no parent
    Then the response status code should be 409
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "name" should be "Category name already exists"
    And exactly one main category named "Indoor" should exist, ignoring letter case

  @category @TC_API_CAT_007
  Scenario: Admin cannot create a category via API when parentId is the ID of a sub-category
    Given the following categories exist:
      | name   | parent |
      | Indoor |        |
      | Cactus | Indoor |
    When the admin creates a category named "Mini" under "Cactus"
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "parentId" should be "Parent category must be a main category"
    And no category named "Mini" should exist

  @category @TC_API_CAT_008
  Scenario: Admin can rename a sub-category via API when a valid new name is sent with the same parent
    Given the following categories exist:
      | name   | parent |
      | Indoor |        |
      | Aloes  | Indoor |
    When the admin updates category "Aloes" with name "Aloeaceae" and parent "Indoor"
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the response should be successful with message "Category updated successfully"
    And the returned category should have name "Aloeaceae" and parent "Indoor"
    And category "Aloes" should have name "Aloeaceae" and parent "Indoor"

  @category @TC_API_CAT_009
  Scenario: Admin cannot update a category via API when parentId is set to the category's own ID
    Given the following categories exist:
      | name    | parent |
      | Outdoor |        |
    When the admin updates category "Outdoor" with name "Outdoor" and parent "Outdoor"
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "parentId" should be "A category cannot be its own parent"
    And category "Outdoor" should have name "Outdoor" and no parent

  @category @TC_API_CAT_010
  Scenario: Admin cannot move a main category under another category via API when the main category has sub-categories
    Given the following categories exist:
      | name    | parent |
      | Indoor  |        |
      | Outdoor |        |
      | Cactus  | Indoor |
    When the admin updates category "Indoor" with name "Indoor" and parent "Outdoor"
    Then the response status code should be 400
    And the response content type should be "application/json"
    And the response should fail with message "Validation failed"
    And the response error for "parentId" should be "A category with sub-categories cannot be moved under another category"
    And category "Indoor" should have name "Indoor" and no parent

  @category @TC_API_CAT_011
  Scenario: Admin can delete a category via API when it has no sub-categories and no plants
    Given the following categories exist:
      | name   | parent |
      | Indoor |        |
      | Herbs  | Indoor |
    When the admin deletes category "Herbs"
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the response should be successful with message "Category deleted successfully"
    And the response should not contain data
    And fetching category "Herbs" should return status 404 with message "Category not found"

  @category @TC_API_CAT_012
  Scenario: Admin cannot delete a main category via API when it has exactly two sub-categories and no associated plants
    Given the following categories exist:
      | name   | parent |
      | Garden |        |
      | Roses  | Garden |
      | Lilies | Garden |
    When the admin deletes category "Garden"
    Then the response status code should be 409
    And the response content type should be "application/json"
    And the response should fail with message "Category cannot be deleted because it has 2 sub-categories."
    And category "Garden" should have name "Garden" and no parent
    And category "Roses" should have name "Roses" and parent "Garden"
    And category "Lilies" should have name "Lilies" and parent "Garden"

  @category @TC_API_CAT_013
  Scenario: Admin gets main categories first when listing categories via API sorted by parent in ascending order
    Given the following categories exist:
      | name    | parent  |
      | Indoor  |         |
      | Outdoor |         |
      | Cactus  | Indoor  |
      | Palms   | Outdoor |
      | Ferns   | Indoor  |
    When the admin lists categories sorted by "parent" in "asc" order
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the response should be successful with message "Categories retrieved successfully"
    And the listed category names should be, in order:
      | name    |
      | Indoor  |
      | Outdoor |
      | Cactus  |
      | Ferns   |
      | Palms   |
    And the total number of listed categories should be 5

  @category @TC_API_CAT_014
  Scenario: Admin gets only main categories sorted by name, without the excluded one, when calling the main-categories API with excludeId
    Given the following categories exist:
      | name    | parent |
      | Outdoor |        |
      | Indoor  |        |
      | Garden  |        |
      | Cactus  | Indoor |
    When the admin requests main categories excluding "Indoor"
    Then the response status code should be 200
    And the response content type should be "application/json"
    And the response should be successful with message "Main categories retrieved successfully"
    And the main categories returned should be, in order:
      | name    |
      | Garden  |
      | Outdoor |

  @category @TC_API_CAT_015
  Scenario: Client cannot create a category via API when a Client token is used
    Given the client is authenticated with the API
    When the client tries to create a category named "Tropical" with no parent
    Then the response status code should be 403
    And the response content type should be "application/json"
    And the response should fail with message "You do not have permission to access this resource"
    And no category named "Tropical" should exist
