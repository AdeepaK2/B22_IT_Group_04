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
| `api/sales/salesApi.ts`, `support/sales/salesData.ts` | SAL – Nethmal | list / delete sale (clean-up only) |
| `ui/catalog/PlantDetailsPage.ts` | SHP – Dinushi | `visit()`, `category()` |

**Test data:** run the suite against a test database. The original `@category` and `@plant` scenarios
delete all sales, plants and categories before and after each scenario (their checks need empty lists).
The two `@concurrency` scenarios clean up only the records they create, including after assertion failures.

**Every module must create its own data – never rely on the app's seeded plants, categories or sales.**
Category and Plant wipe them, so a test that expects seeded data passes or fails depending on which
feature ran before it. Build your preconditions with the shared steps in `step_definitions/common/test-data.steps.ts`
(`the following categories exist:`, `the following plants exist:`, `plant … belongs to category …`).

## Running the tests

| Command | Runs |
|---|---|
| `npm test` | everything (headless) |
| `npm run test:api` / `npm run test:ui` | all API / all UI features |
| `npm run test:category` | Category features only |
| `npm run test:category:concurrency` | Two API regression tests for simultaneous category writes |
| `npm run test:dry` | dry run – checks every step has exactly one definition |
| `npm run test:firefox` | everything in Firefox (needs Firefox installed) |
| `npx cypress run --expose tags=@TC_API_CAT_013` | one scenario (or any tag expression) |
| `npm run cy:open` | interactive runner |
| `npm run test:record` | everything, recorded to Cypress Cloud (needs `CYPRESS_RECORD_KEY` in `.env`) |
| `npm run test:ci` | what Jenkins runs: starts the app if it is not running, runs the tests, stops the app. Filter with `TEST_MODULE`, `TEST_LAYER`, `TEST_TAGS`, `TEST_BROWSER` variables; app log in `logs/app.log` |

Cypress 16 note: tag filters and `dryRun` are passed with `--expose`, not `--env`.

Run either concurrency case by appending `-- --expose tags=@BUG_CAT_003` or
`-- --expose tags=@BUG_CAT_004` to `npm run test:category:concurrency`. The checks can fail when
the writes overlap and the app saves an invalid hierarchy or a duplicate category.

## Allure report

Every `cypress run` writes fresh results to `allure-results/` (the previous run's results are cleared).
Then, from the repo root (needs Java, which the app already needs):

| Command | Does |
|---|---|
| `npm run report` | builds the HTML report and opens it in the browser |
| `npm run report:generate` | builds the report into `allure-report/` only |
| `npm run report:open` | opens an already built report |

In the report, each scenario is named by its test case ID (e.g. `TC_API_CAT_001 – …`) and grouped by
module and API/UI, with the Gherkin steps, every request and assertion, and a screenshot of a failure.
Failed assertions are listed under **Product defects**, other errors under **Test defects**.
Labels come from `support/common/hooks.ts`, using the feature's folder (`features/<api|ui>/<module>/`),
so put your feature files in your module folder and tag scenarios with their ID – nothing else is needed.

## Jenkins

The pipeline is in [`Jenkinsfile`](Jenkinsfile). For each build it installs the packages, starts the app
(port 8080, its own database `qa_training_app_ci`), runs Cypress and publishes the Allure report.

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
- No hard-coded values in step definitions; payloads come from `resources/payloads`.
- No duplicate step definitions – shared steps go in `step_definitions/common`.
- No `cy.wait(<ms>)` / fixed sleeps – wait for elements or requests instead.
- Each test creates its own data and runs on its own, in any order.

## Branches

- `main` holds the shared structure.
- Each member works on **their own branch**, named `<index>-<area>` (e.g. `224110P-category`), and **never deletes it**.
