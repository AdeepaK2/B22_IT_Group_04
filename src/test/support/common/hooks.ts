// Area: SHARED (all modules). Allure report labels for every scenario, written once.
// The module comes from the feature path (features/<api|ui>/<module>/), so no extra tags are needed.
// Owners: add your module below only if its folder name is missing.

import { Before } from "@badeball/cypress-cucumber-preprocessor";
import * as allure from "allure-js-commons";

const MODULES: Record<string, { name: string; owner: string }> = {
  admin: { name: "Admin Access, Dashboard & Users (ADM)", owner: "Lasitha" },
  category: { name: "Category Management (CAT)", owner: "Adeepa" },
  plant: { name: "Plant Management (PLT)", owner: "Renulucshmi" },
  sales: { name: "Sales Management (SAL)", owner: "Nethmal" },
  "client-auth": { name: "Client Registration & Login (REG)", owner: "Dinusha" },
  catalog: { name: "Plant Catalog & Purchasing (SHP)", owner: "Dinushi" },
};

/** Test case / bug IDs, e.g. @TC_API_CAT_001 or @BUG_CAT_003 – shown in front of the scenario name. */
const CASE_ID = /^@((?:TC|BUG)_\w+)$/;

Before({ name: "Allure report labels" }, function ({ pickle, gherkinDocument }) {
  const [, layer = "", folder = ""] = /features[\\/](api|ui)[\\/]([^\\/]+)[\\/]/.exec(pickle.uri) ?? [];
  const module = MODULES[folder] ?? { name: folder || "Unknown module", owner: "" };
  const layerName = layer.toUpperCase();
  const tags = pickle.tags.map((t) => t.name);
  const caseId = tags.map((t) => CASE_ID.exec(t)?.[1]).find(Boolean);

  if (caseId) allure.displayName(`${caseId} – ${pickle.name}`);
  // Behaviors tab: module → feature.  Suites tab: API/UI → module → feature.
  allure.epic(module.name);
  allure.feature(gherkinDocument.feature?.name ?? "");
  allure.parentSuite(layerName);
  allure.suite(module.name);
  allure.subSuite(gherkinDocument.feature?.name ?? "");
  allure.layer(layerName);
  if (module.owner) allure.owner(module.owner);
  allure.tags(...tags.map((t) => t.slice(1)));
});
