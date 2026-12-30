# Area: REG – Client Registration & Login (owner: Dinusha, 225034T) – SRS 4.2, 4.3, 6.6.4
# Exploratory security regression for BUG_REG_002: A deactivated Client's token gets Admin access.
# Fails while BUG_REG_002 is open: Admin APIs return HTTP 200 to a deactivated Client's token,
# exposing Client account data and allowing unauthorized self-reactivation.

@client-auth @security
Feature: Deactivated Client Session Security
  As a system administrator, I require deactivated Client tokens to be rejected by all protected APIs,
  so that an inactive Client session cannot read Client account data or reactivate itself via Admin APIs.

  @BUG_REG_002 @known-bug
  Scenario: Deactivated Client token is rejected with 401 on Admin APIs and cannot access data or reactivate itself
    Given a registered client account "reg_bug_002" exists with email "reg.bug.002@example.com" and password "BugRegPass123" and status "ACTIVE"
    And the registered client "reg_bug_002" has obtained an API token using password "BugRegPass123"
    And the admin has deactivated the registered client "reg_bug_002"
    When the deactivated client sends Admin API requests to list users and reactivate "reg_bug_002"
    Then both Admin API requests should be rejected with 401, Client account data should be withheld, and "reg_bug_002" should remain "INACTIVE"
