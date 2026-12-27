// Area: SHARED (CI). Jenkins pipeline for the whole group: install → start the app → run Cypress
// → publish the Allure report. Works on a Windows or a Linux Jenkins (see cmd() at the bottom).
// Setup (plugins, credentials, tools): README, section "Jenkins".
//
// Build result: SUCCESS = all scenarios passed, UNSTABLE = some scenarios failed (app defects –
// read the Allure report), FAILURE = the tests could not run (app did not start, install failed …).

pipeline {
  agent any

  parameters {
    choice(name: 'TEST_MODULE', choices: ['**', 'admin', 'category', 'plant', 'sales', 'client-auth', 'catalog'],
           description: 'Module folder to run (** = all modules)')
    choice(name: 'TEST_LAYER', choices: ['**', 'api', 'ui'], description: 'API tests, UI tests or both (**)')
    string(name: 'TEST_TAGS', defaultValue: '', trim: true,
           description: 'Optional Cucumber tag expression, e.g. @TC_API_CAT_001 or "@category and not @concurrency"')
    choice(name: 'TEST_BROWSER', choices: ['electron', 'chrome', 'firefox'],
           description: 'Browser for UI tests (chrome/firefox must be installed on the Jenkins machine)')
  }

  triggers {
    // A Jenkins on a laptop cannot receive GitHub webhooks, so check GitHub for new commits instead.
    pollSCM('H/5 * * * *')
  }

  options {
    buildDiscarder(logRotator(numToKeepStr: '20'))
    timeout(time: 45, unit: 'MINUTES')
    disableConcurrentBuilds()
    // Every branch's build uses port 8080 and the same CI database: one build at a time across all
    // branches (Lockable Resources plugin).
    lock('qa-training-app')
  }

  environment {
    // CI gets its own database, so a build never wipes a member's local data (and vice versa).
    // Real environment variables override application.yml; MySQL creates the database on first start.
    DB_HOST = 'localhost'
    DB_PORT = '3306'
    DB_NAME = 'qa_training_app_ci'
    SPRING_DATASOURCE_URL = "jdbc:mysql://${DB_HOST}:${DB_PORT}/${DB_NAME}?serverTimezone=UTC&createDatabaseIfNotExist=true"
  }

  stages {
    stage('Install') {
      steps {
        cmd('npm ci')
        // Make sure the Cypress binary is there even if npm skipped install scripts.
        cmd('npx cypress install')
        cmd('npx cypress verify')
      }
    }

    stage('Test') {
      steps {
        script {
          int code
          withCredentials([
            usernamePassword(credentialsId: 'qa-app-db', usernameVariable: 'DB_USERNAME', passwordVariable: 'DB_PASSWORD'),
            string(credentialsId: 'qa-app-jwt-secret', variable: 'JWT_SECRET'),
            string(credentialsId: 'qa-app-admin-password', variable: 'ADMIN_PASSWORD'),
            string(credentialsId: 'qa-app-client-password', variable: 'CLIENT_PASSWORD'),
<<<<<<< HEAD
            string(credentialsId: 'qa-app-catalog-client-password', variable: 'CATALOG_CLIENT_PASSWORD')
=======
            string(credentialsId: 'qa-test-client-password', variable: 'TEST_CLIENT_PASSWORD')
>>>>>>> origin/main
          ]) {
            // Reads TEST_MODULE / TEST_LAYER / TEST_TAGS / TEST_BROWSER (build parameters are env vars).
            code = cmd('node scripts/ci-run.mjs', true)
          }
          if (code == 1) {
            unstable('Some scenarios failed – see the Allure report.')
          } else if (code != 0) {
            error("Tests could not run (exit code ${code}) – see the console output and logs/app.log.")
          }
        }
      }
    }
  }

  post {
    always {
      // Allure Jenkins plugin – keeps history, so the report shows trends across builds.
      allure(commandline: 'allure', includeProperties: false, results: [[path: 'allure-results']])
      archiveArtifacts(artifacts: 'cypress/screenshots/**, logs/app.log', allowEmptyArchive: true)
    }
  }
}

/** Runs a command with sh on Linux/macOS agents and bat on Windows agents. */
def cmd(String command, boolean returnStatus = false) {
  return isUnix() ? sh(script: command, returnStatus: returnStatus)
                  : bat(script: command, returnStatus: returnStatus)
}
