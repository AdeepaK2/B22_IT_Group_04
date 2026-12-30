# Area: CAT – Category Management (224110P). Exploratory regressions, SRS 6.3.2 and 7.3.
@category @concurrency
Feature: Concurrent category writes
  Background:
    Given the admin is authenticated with the API

  @BUG_CAT_003 @known-bug
  Scenario: Simultaneous moves cannot create a third level or hide stock
    Given the following categories exist:
      | name       | parent     |
      | Origin 430 |            |
      | Root 430   |            |
      | Middle 430 |            |
      | Leaf 430   | Origin 430 |
    And plant "QA Fern 430" belongs to category "Leaf 430"
    And the guest can find "QA Fern 430" in stock under "Origin 430"
    When the admin moves "Middle 430" under "Root 430" and "Leaf 430" under "Middle 430" at the same time
    Then one move should return 200 and the other 400 while "QA Fern 430" stays visible under its main category

  @BUG_CAT_004 @known-bug
  Scenario: Simultaneous creates cannot save two identical sub-categories
    Given the following categories exist:
      | name     | parent |
      | Seasonal |        |
    When the admin sends two requests to create "Herbs" under "Seasonal" at the same time
    Then one create should return 201 and the other 409 with only one matching sub-category saved
