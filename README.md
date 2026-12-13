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

## How to run – step by step

You need **Java 21**, **MySQL 8** (running) and **Node.js**. Two terminals: one runs the app, one runs the tests.

**One-time setup**

1. Install the test tools (repo root):
   ```bash
   npm install
   ```
2. Make sure a MySQL database named `qa_training_app` exists. If you have run the app before, it already does.
   If not, in MySQL (in MySQL Shell, type `\sql` first):
   ```sql
   CREATE DATABASE qa_training_app;
   ```
3. Create your secrets file: copy `.env.example` to `.env` (repo root) and fill it in:
   ```
   DB_USERNAME=root
   DB_PASSWORD=root
   JWT_SECRET=<any 32+ random characters>
   ADMIN_PASSWORD=Admin@123
   CLIENT_PASSWORD=User@123
   ```
   `DB_USERNAME` / `DB_PASSWORD` = the MySQL account you log in with; the last two are the app's default
   accounts. No comments on the same line as a value. `.env` is git-ignored – never commit it.
   Cypress reads the same file (`cypress.config.ts`): the Sales tests use the DB account to give sales a
   fixed sold time (optional `DB_HOST` / `DB_PORT` / `DB_NAME`, defaults `localhost` / `3306` / `qa_training_app`).

**Every time**

4. **Terminal 1 – start the app** and leave it running:
   ```bash
   cd src/main
   java -jar qa-training-app.jar
   ```
   Wait for `Tomcat started on port 8080`. Check http://localhost:8080/api/health shows `"status":"UP"`.
5. **Terminal 2 – run the tests** (repo root), either:
   - **Watch them run:** `npm run cy:open` → **E2E Testing** → pick a browser → click a `.feature` file.
   - **Headless:** `npm run test:category` (or any command in [Running the tests](#running-the-tests)).
     A pass/fail table prints at the end; failure screenshots go to `cypress/screenshots/`.
6. Stop the app with `Ctrl+C` in Terminal 1 when done.

On Jenkins, set the `.env` names as environment variables instead of using the file.
App details and troubleshooting: [`src/main/README.md`](src/main/README.md).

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

Files added to other areas by Sales (224065F) – owners, please extend them:

| File | Area / owner | What is there |
|---|---|---|
| `api/catalog/purchaseApi.ts` | SHP – Dinushi | `buy()`, `list()` (Client purchases) |
| `api/client-auth/clientAuthApi.ts` | REG – Dinusha | `register()` |
| `api/plant/plantApi.ts`, `support/plant/plantData.ts` | PLT – Renulucshmi | `inStock()`; price/stock in `createPlant()`, `setPlantStock()` |
| `ui/plant/PlantListPage.ts`, `ui/plant/PlantFormPage.ts` | PLT – Renulucshmi | stock column, Edit; quantity + Save |
| `ui/admin/AdminLoginPage.ts`, `ui/admin/DashboardPage.ts` | ADM – Lasitha | `heading()`; `visit()` |

Shared pieces added by Sales: `ui/common/AdminNav.ts` (left navigation), `ConfirmDialog.cancel()`,
`step_definitions/common/navigation.steps.ts` (address, tab title, guest, navigation), and in
`common/test-data.steps.ts` the steps `the following plants exist:`, `the following sales exist, oldest first:`,
`plant "X" has stock N` and `plant "X" should have stock N`.

**Test data:** the app has no reset endpoint. `@category` scenarios delete all **sales, plants and
categories** before and after each scenario (`support/category/hooks.ts`), so every module's tests must
create their own data and never rely on data left in the database. `@sales` scenarios do the same
(`support/sales/hooks.ts`).

Sales notes: the API stamps every sale with the current time, so a sale with a `sold at` value is moved to that
time in the database by a Node task (`support/sales/salesTasks.ts`, needs the DB account above). The Client
accounts named in Sales test data (`qa_buyer`, `qa_other`, `api_buyer`) are registered on first use and reused,
because users cannot be deleted.

## Running the tests

| Command | Runs |
|---|---|
| `npm test` | everything (headless) |
| `npm run test:api` / `npm run test:ui` | all API / all UI features |
| `npm run test:category` | Category features only |
| `npm run test:sales` | Sales features only |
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
