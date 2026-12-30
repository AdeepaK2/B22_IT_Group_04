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

You need **Java 21**, **MySQL 8** (running) and **Node.js** (24 recommended). Two terminals: one runs the app, one runs the tests.

**One-time setup**

1. Install the test tools (repo root):
   ```bash
   npm install
   ```
2. Use a dedicated test database. Category, Plant and Sales tests delete all sales, plants and categories.
   Make sure a MySQL database named `qa_training_app` exists. If you have run the app before, it already does.
   If not, in MySQL (in MySQL Shell, type `\sql` first):
   ```sql
   CREATE DATABASE qa_training_app;
   ```
3. Create your secrets file: copy `.env.example` to `.env` (repo root) and fill it in:
   ```
   DB_USERNAME=root
   DB_PASSWORD=<your MySQL password>
   JWT_SECRET=<any 32+ random characters>
   ADMIN_PASSWORD=<seeded Admin password>
   CLIENT_PASSWORD=<seeded Client password>
   TEST_CLIENT_PASSWORD=<password for additional test Clients>
   ```
   Use the existing passwords for previously created accounts. On a fresh database, choose a separate
   `TEST_CLIENT_PASSWORD` that meets the Client registration rules. Keep `.env` private and git-ignored.
   Cypress reads the same file (`cypress.config.ts`): the Sales tests use the DB account to give sales a
   fixed sold time. The task uses `SPRING_DATASOURCE_URL` when set. Otherwise `DB_HOST`, `DB_PORT` and
   `DB_NAME` default to `localhost`, `3306` and `qa_training_app`. Keep them aligned with `application.yml`.

**Every time**

4. **Terminal 1 – start the app** and leave it running:
   ```bash
   cd src/main
   java -jar qa-training-app.jar
   ```
   Wait for `Tomcat started on port 8080`. Check http://localhost:8080/api/health shows `"status":"UP"`.
5. **Terminal 2 – run the tests** (repo root), either:
   - **Watch them run:** `npm run cy:open` → **E2E Testing** → pick a browser → click a `.feature` file,
     or hover a folder (or the top of the list) and click **Run N specs** to run them all.
   - **Headless:** `npm run test:category` (or any command in [Running the tests](#running-the-tests)).
     A pass/fail table prints at the end; failure screenshots go to `cypress/screenshots/`.
6. Stop the app with `Ctrl+C` in Terminal 1 when done.

On Jenkins the same values come from Jenkins credentials – see [Jenkins](#jenkins).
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
| `api/sales/salesApi.ts`, `support/sales/salesData.ts` | SAL – Nethmal | create, list and delete sales, including fixture cleanup |
| `ui/catalog/PlantDetailsPage.ts` | SHP – Dinushi | `visit()`, `category()` |

Files added to other areas by Sales (224065F) – owners, please extend them:

| File | Area / owner | What is there |
|---|---|---|
| `api/catalog/purchaseApi.ts` | SHP – Dinushi | `buy()`, `list()` (Client purchases) |
| `api/client-auth/clientAuthApi.ts` | REG – Dinusha | `register()` |
| `api/plant/plantApi.ts`, `support/plant/plantData.ts` | PLT – Renulucshmi | `inStock()`, price/stock in `createPlant()`, `setPlantStock()`, `stockOf()` |
| `ui/plant/PlantListPage.ts`, `ui/plant/PlantFormPage.ts` | PLT – Renulucshmi | stock column, Edit; quantity + Save |
| `ui/admin/AdminLoginPage.ts`, `ui/admin/DashboardPage.ts` | ADM – Lasitha | `heading()`; `visit()` |

Shared pieces added by Sales: `ui/common/AdminNav.ts` (left navigation), `ConfirmDialog.cancel()`,
`step_definitions/common/navigation.steps.ts` (address, tab title, guest, navigation), and in
`common/test-data.steps.ts` the steps `the following plants exist:`, `the following sales exist, oldest first:`,
`plant "X" has stock N` and `plant "X" should have stock N`.

**Test data:** run the suite against a test database. All Sales, Plant and regular Category scenarios
delete all sales, plants and categories before and after each scenario (their checks need empty lists).
The two Category concurrency scenarios clean up only the records they create, including after assertion failures.

**Every module must create its own data – never rely on the app's seeded plants, categories or sales.**
Category, Plant and Sales wipe them, so a test that expects seeded data passes or fails depending on which
feature ran before it. Build your preconditions with the shared steps in `step_definitions/common/test-data.steps.ts`
(`the following categories exist:`, `the following plants exist:`, `plant … belongs to category …`).

Sales notes: the API stamps every sale with the current time, so a sale with a `sold at` value is moved to that
time in the database by a Node task (`support/sales/salesTasks.ts`, needs the DB account above). The Client
accounts named in Sales test data (`qa_buyer`, `qa_other`, `api_buyer`) are registered on first use and reused,
because users cannot be deleted. The shared helper in `support/common/auth.ts` uses `TEST_CLIENT_PASSWORD`
for registration and login. Changing the variable alone leaves existing accounts with their original password.

## Running the tests

Start the app first (step 4 above), then run any command below from the repo root.
They work in PowerShell, Command Prompt and Git Bash.

**Passing options through npm:** anything after `--` goes to Cypress. `npm run test:category --browser chrome`
does **not** work (npm keeps the option); `npm run test:category -- --browser chrome` does.

### The whole suite

| Command | Runs |
|---|---|
| `npm test` | every feature, API and UI, headless |
| `npm run test:api` | all API features |
| `npm run test:ui` | all UI features |
| `npm run cy:open` | interactive runner – pick a browser, click a feature or **Run N specs** |

### One module (area)

Replace `<module>` with the folder name: `admin`, `category`, `plant`, `sales`, `client-auth`, `catalog`.

| Command | Runs |
|---|---|
| `npm test -- --spec "src/test/features/**/<module>/*.feature"` | that module's API and UI features |
| `npm test -- --spec "src/test/features/api/<module>/*.feature"` | that module's API features only |
| `npm test -- --spec "src/test/features/ui/<module>/*.feature"` | that module's UI features only |
| `npm run test:category` | shortcut for Category (API, UI and concurrency) |
| `npm run test:category:concurrency` | the two Category concurrency regressions only |
| `npm run test:sales` | Sales API and UI (15 scenarios each) |

Example: `npm test -- --spec "src/test/features/**/plant/*.feature"`

### One test case, or a group of tags

Every scenario is tagged with its test case ID (`@TC_API_CAT_001`) or bug ID (`@BUG_CAT_003`).

| Command | Runs |
|---|---|
| `npm test -- --expose tags=@TC_API_CAT_013` | one test case |
| `npm test -- --expose tags=@BUG_CAT_004` | one bug regression |
| `npm test -- --expose "tags=@TC_UI_CAT_001 or @TC_UI_CAT_002"` | a few test cases |
| `npm test -- --expose "tags=@category and not @concurrency"` | Category without the concurrency checks |

Only the features that contain a matching tag are opened, so these stay fast.
Cypress 16 note: tag filters and `dryRun` are passed with `--expose`, not `--env`.

### Browser

| Command | Runs in |
|---|---|
| `npm run test:firefox` | Firefox – everything (Firefox must be installed) |
| `npm run test:category -- --browser firefox` | Firefox – any other command, same pattern |
| `npm test -- --browser chrome` | Chrome |
| `npm test -- --headed` | opens the browser window so you can watch (default browser) |

The Browser line at the top of the run output shows which browser was actually used.
Without `--browser` Cypress uses Electron (works, but Cypress marks it deprecated).

### Checks and other runs

| Command | Does |
|---|---|
| `npm run test:dry` | dry run – checks every step has exactly one definition, runs nothing |
| `npm run test:ci` | what Jenkins runs: starts the app if it is not running, runs the tests, stops the app; app log in `logs/app.log` |
| `npm run test:record` | everything, recorded to Cypress Cloud (needs `CYPRESS_RECORD_KEY` in `.env`) |

`npm run test:ci` takes the same filters as the Jenkins build, as environment variables:
`TEST_MODULE` (folder name), `TEST_LAYER` (`api` / `ui`), `TEST_TAGS`, `TEST_BROWSER`.

```powershell
# PowerShell
$env:TEST_MODULE="category"; $env:TEST_LAYER="api"; npm run test:ci
```
```bash
# Git Bash
TEST_MODULE=category TEST_LAYER=api npm run test:ci
```
(PowerShell keeps these variables until you close the window – `Remove-Item Env:TEST_*` clears them.)

### After a run

- Pass/fail table at the end of the output; screenshots of failures in `cypress/screenshots/`.
- `npm run report` builds and opens the Allure report (see below).
- Scenarios tagged `@known-bug` are **expected to fail**: they reproduce defects of the app and stay failing
  until the app is fixed. The `@BUG-…` tag next to it is the ID in the group bug report
  (a comment above the scenario explains a bug that has no ID yet).
  `npm test -- --expose "tags=not @known-bug"` runs everything else, so any failure there is new.
- The two `@BUG_CAT_` scenarios reproduce reported bugs
  (both writes succeed when they overlap, giving a third category level or a duplicate category).
- Plant regressions cover low-stock badges (`@BUG_PLANT_001`), zero prices (`@BUG_PLANT_002`) and
  pagination (`@BUG_PLANT_003`).
- Sales case `TC_UI_SALES_004` reproduces `BUG_SALES_003` when the app sends the impossible date
  `2026-02-30` to the API and displays a `soldFrom` error. Run it with `npm run test:sales -- --expose tags=@BUG_SALES_003`.
- Sales case `TC_API_SALES_014` sets and verifies three units in stock before deletion. The test checks
  that deleting a two-unit purchase restores five units. It does not test the original purchase deduction.

## Allure report

Every `cypress run` writes fresh results to `allure-results/` (the previous run's results are cleared).
For a Sales-only report, start the app and run these commands separately from the repo root.
Generate the report even when Cypress returns a failing exit code. A new test run replaces the raw results.

```bash
npm run test:sales
npm run report:single
```

Open [the standalone report](reports/allure/index.html) directly in a browser. It includes both Sales
layers and any failure screenshots. The following commands also work for the other modules.

| Command | Does |
|---|---|
| `npm run report` | builds the HTML report and opens it in the browser |
| `npm run report:generate` | builds the report into `allure-report/` only |
| `npm run report:open` | opens an already built report |
| `npm run report:single` | builds a standalone HTML file at `reports/allure/index.html` |

In the report, each scenario is named by its test case ID (e.g. `TC_API_CAT_001 – …`) and grouped by
module and API/UI, with Gherkin steps, request methods, routes, status codes, assertions and failure screenshots.
Raw request and response parameters are omitted to keep login credentials and tokens out of the report.
Failed assertions are listed under **Assertion failures — requires triage**: a failed assertion can come
from a product defect, wrong test data, a wrong expected result or a test code defect, so check each one
before raising a bug. Other errors are listed under **Test defects**.
Labels come from `support/common/hooks.ts`, using the feature's folder (`features/<api|ui>/<module>/`),
so put your feature files in your module folder and tag scenarios with their ID – nothing else is needed.

## Jenkins

The pipeline is in [`Jenkinsfile`](Jenkinsfile). For each build it installs the packages, starts the app
(port 8080, its own database `qa_training_app_ci`), runs Cypress and publishes the Allure report.
Stop any local app on port 8080 first. CI refuses to reuse an app whose database it cannot verify.
The Jenkins configuration maps `TEST_CLIENT_PASSWORD` to the secret text credential
`qa-test-client-password`. Restart the local Jenkins after updating `.env` to reload credentials.

| Build result | Meaning |
|---|---|
| 🟢 Success | every scenario passed |
| 🟡 Unstable | some scenarios failed – app defects, open the **Allure Report** of the build |
| 🔴 Failure | the tests could not run (app did not start, install failed, no scenario matched) |

**Run Jenkins on your own PC** (needs the same Java, MySQL and Node as the tests – nothing else):

1. Add `JENKINS_ADMIN_PASSWORD=<a password you choose>` to your `.env` (see `.env.example`).
2. `npm run jenkins` – leave it running. The first start downloads Jenkins and its plugins (a few minutes).
3. Open http://localhost:9090 and log in as `admin` with that password.
4. Open the job **B22_IT_GROUP_04 – QA Training App tests**. Every GitHub branch that has a `Jenkinsfile`
   appears in it and is built when it changes (GitHub is checked every 5 minutes; or click **Scan
   Multibranch Pipeline Now**). Click a branch → **Build with Parameters** to run one module, API/UI,
   tags or a browser.
5. Stop Jenkins with `Ctrl+C`.

Everything (login, plugins, credentials, Allure tool, job) is set up automatically from
[`ci/jenkins/`](ci/jenkins/) – there is nothing to click through. The credentials are read from your
`.env`; Jenkins keeps its data in `~/.jenkins-b22`. Jenkins listens on this PC only; to let others on
the same network open it, start it with the variable `JENKINS_LISTEN=0.0.0.0`.

**Your branch in Jenkins:** merge `main` (or the branch that has the `Jenkinsfile`) into your branch
and push – Jenkins then builds it. The `TEST_MODULE` choice lists every module folder name.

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
- API checks: no built-in/chained assertions on the request. Capture the response, then check it separately
  with `assert` (the Cypress equivalent of JUnit `assertEquals`).
- Locators only in page objects – never `cy.get(…)` in a step definition.
- No hard-coded values in step definitions; payloads come from `resources/payloads`.
- No duplicate step definitions – shared steps go in `step_definitions/common`.
- No `cy.wait(<ms>)` / fixed sleeps – wait for elements or requests instead.
- Each test creates its own data and runs on its own, in any order.

## Branches

- `main` holds the shared structure.
- Each member works on **their own branch**, named `<index>-<area>` (e.g. `224110P-category`), and **never deletes it**.
