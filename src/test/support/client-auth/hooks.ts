// Area: REG – Client Registration & Login (owner: Dinusha, 225034T).
// Hooks for @client-auth scenarios: cleans up every test Client account created during the scenario
// in Mocha's afterEach so cleanup runs even after assertion failures (including bug regressions).

import { clearTrackedUsers } from "@support/client-auth/clientAuthData";

// Cucumber skips remaining steps after a failed assertion; Mocha always runs afterEach.
afterEach(() => {
  clearTrackedUsers();
});
