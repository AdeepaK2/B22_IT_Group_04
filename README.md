# B22_IT_GROUP_04

IS4600 IT Quality Assurance – Group 04 test automation for the **QA Training App** (SRS v2.2).
Stack: **Cucumber (BDD) + Cypress**, API and UI tests, Allure report, Jenkins pipeline.

## Folder structure

`src/main` = the application we test (we only run it, no development).
`src/test` = all our test code.

```
src/
├─ main/                      Application under test – just run it
│  ├─ qa-training-app.jar
│  ├─ application.yml
│  └─ QA_Training_App_Deployment_Guide.pdf
└─ test/                      Our automation – every layer has ONE SUBFOLDER PER MODULE + common/
   ├─ api/                    API clients (send requests, return the response – no assertions)
   │  ├─ common/              apiClient.ts – the one request spec (base URL, Bearer token, JSON)
   │  └─ <module>/            e.g. category/categoryApi.ts
   ├─ ui/                     Page Objects – one per page: private locators + public actions
   │  ├─ common/              Shared components, e.g. ConfirmDialog.ts
   │  └─ <module>/            e.g. category/CategoryListPage.ts, category/CategoryFormPage.ts
   ├─ features/               Gherkin .feature files (what is tested, not how)
   │  ├─ api/<module>/        e.g. api/category/category.feature
   │  └─ ui/<module>/
   ├─ step_definitions/       Glue between feature steps and api/ or ui/ – assertions live here
   │  ├─ common/              Shared steps, defined ONCE: login, test data, API response checks
   │  ├─ api/<module>/
   │  └─ ui/<module>/
   ├─ support/
   │  ├─ common/              Shared helpers: login/session, alias names
   │  └─ <module>/            Module data helpers and hooks (e.g. category/hooks.ts)
   └─ resources/
      ├─ payloads/<module>/   JSON request bodies – no hard-coded payloads in code
      └─ testdata/            Other test data
```

Flow: **feature file → step definition → page object (UI) / API client (API)**.

Run the app: `cd src/main` then `java -jar qa-training-app.jar` (Java 21 + MySQL 8). Details in [`src/main/README.md`](src/main/README.md).

## Ownership – who writes what

- **Your module folders** (`*/category/`, `*/plant/`, …) belong to the module owner (table below).
- **`common/` folders** are shared by everyone. Before adding a step or helper, search `common/` first –
  if it exists, reuse it; never write a second version (duplicate step definitions lose marks).
- **Cross-area rule:** if your tests need something from another member's area (e.g. Category needs
  "create a plant"), write only the minimal method **in that area's folder/file**, with a header comment,
  and tell the owner. The owner then extends that same file – nobody creates a second copy.
- Every `.ts` file starts with an `// Area: …` header naming the owner.

Files currently added to other areas by Category (224110P) – owners, please extend them:

| File | Area / owner | What is there |
|---|---|---|
| `api/admin/adminAuthApi.ts` | ADM – Lasitha | `login()` |
| `api/client-auth/clientAuthApi.ts` | REG – Dinusha | `login()` |
| `api/plant/plantApi.ts`, `support/plant/plantData.ts`, `resources/payloads/plant/plant.json` | PLT – Renulucshmi | create / list / delete plant |
| `api/sales/salesApi.ts`, `support/sales/salesData.ts` | SAL – Nethmal | list / delete sale (clean-up only) |
| `ui/catalog/PlantDetailsPage.ts` | SHP – Dinushi | `visit()`, `category()` |

**Test data:** the app has no reset endpoint. `@category` scenarios delete all **sales, plants and
categories** before and after each scenario (`support/category/hooks.ts`), so every module's tests must
create their own data and never rely on data left in the database.

## Running the tests

| Command | Runs |
|---|---|
| `npm test` | everything (headless) |
| `npm run test:api` / `npm run test:ui` | all API / all UI features |
| `npm run test:category` | Category features only |
| `npm run test:dry` | dry run – checks every step has exactly one definition |
| `npm run test:firefox` | everything in Firefox (needs Firefox installed) |
| `npx cypress run --expose tags=@TC_API_CAT_013` | one scenario (or any tag expression) |
| `npm run cy:open` | interactive runner |

Cypress 16 note: tag filters and `dryRun` are passed with `--expose`, not `--env`.

## Naming

Module folder names and IDs use the Task 1 area prefix:

| Area | Owner | Prefix | File name |
|---|---|---|---|
| Admin Access, Dashboard & Users | Lasitha | ADM | `admin` |
| Category Management | Adeepa | CAT | `category` |
| Plant Management | Renulucshmi | PLT | `plant` |
| Sales Management | Nethmal | SAL | `sales` |
| Client Registration & Login | Dinusha | REG | `client-auth` |
| Plant Catalog & Purchasing | Dinushi | SHP | `catalog` |

Examples: `src/test/features/api/category/category.feature`, `src/test/step_definitions/api/category/category.steps.ts`,
`src/test/api/category/categoryApi.ts`, `src/test/ui/category/CategoryListPage.ts`,
`src/test/resources/payloads/category/category.json`.

Tag each scenario with its area and test case ID, e.g. `@category @TC_API_CAT_001`.

## Rules (from lectures)

- One test case = one scenario. Login is a precondition (`Given`), not a test.
- Assertions only in step definitions – never inside page objects or API clients.
- No hard-coded values in step definitions; payloads come from `resources/payloads`.
- No duplicate step definitions – shared steps go in `step_definitions/common`.
- No `cy.wait(<ms>)` / fixed sleeps – wait for elements or requests instead.
- Each test creates its own data and runs on its own, in any order.

## Branches

- `main` holds the shared structure.
- Each member works on **their own branch** (e.g. `adeepa-category`) and **never deletes it**.
