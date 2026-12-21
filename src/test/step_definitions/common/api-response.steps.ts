// Area: SHARED (all modules). Generic checks on the last API response (aliased as @response).
// Every module's When step stores its response with .as("response") and reuses these Then steps.
// Lecturer's rule: no built-in / chained assertions on the request – the response is captured
// first, then validated separately here with assert (the Cypress equivalent of JUnit assertEquals).

import { Then } from "@badeball/cypress-cucumber-preprocessor";
import { ApiBody, mediaType } from "../../api/common/apiClient";
import { lastResponse } from "../../support/common/aliases";

Then("the response content type should be {string}", (expectedType: string) => {
  lastResponse<ApiBody>().then((response) => {
    const header = response.headers["content-type"];
    assert.isDefined(header, "Content-Type response header");
    assert.strictEqual(mediaType(header), expectedType, `Content-Type response header (raw: ${header})`);
  });
});

Then("the response status code should be {int}", (expectedStatus: number) => {
  lastResponse<ApiBody>().then((response) => {
    assert.strictEqual(
      response.status,
      expectedStatus,
      `HTTP status code (body: ${JSON.stringify(response.body)})`,
    );
  });
});

Then("the response should be successful with message {string}", (expectedMessage: string) => {
  lastResponse<ApiBody>().then((response) => {
    assert.strictEqual(response.body.success, true, "response 'success' flag");
    assert.strictEqual(response.body.message, expectedMessage, "response 'message'");
  });
});

Then("the response should fail with message {string}", (expectedMessage: string) => {
  lastResponse<ApiBody>().then((response) => {
    assert.strictEqual(response.body.success, false, "response 'success' flag");
    assert.strictEqual(response.body.message, expectedMessage, "response 'message'");
  });
});

Then("the response error for {string} should be {string}", (field: string, expectedError: string) => {
  lastResponse<ApiBody>().then((response) => {
    assert.isObject(response.body.errors, "response 'errors' object");
    assert.strictEqual(response.body.errors?.[field], expectedError, `validation error for field '${field}'`);
  });
});

Then("the response should not contain data", () => {
  lastResponse<ApiBody>().then((response) => {
    assert.notProperty(response.body, "data", "response body");
  });
});
