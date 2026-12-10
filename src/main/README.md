# QA Training App (application under test)

Build given with **Task 3** (SRS v2.2, Deployment Guide v1.2, Dec 2026).

| File | Purpose |
|---|---|
| `qa-training-app.jar` | The application: APIs, Swagger UI, Admin App, Client App |
| `application.yml` | Settings: port, MySQL connection, token secret, default accounts |
| `QA_Training_App_Deployment_Guide.pdf` | Full setup steps and troubleshooting |

## Run it

Needs **Java 21** and **MySQL 8**.

1. First time only, in MySQL as an admin user:
   ```sql
   CREATE DATABASE qa_training_app;
   CREATE USER 'qa_user'@'%' IDENTIFIED BY 'Qa@12345';
   GRANT ALL PRIVILEGES ON qa_training_app.* TO 'qa_user'@'%';
   FLUSH PRIVILEGES;
   ```
2. In the repo root, copy `.env.example` to `.env` and fill it in: your MySQL username/password,
   a `JWT_SECRET` of at least 32 random characters, and the admin/client passwords.
   `application.yml` reads these as `${NAME}`; `.env` is git-ignored, so secrets are never committed.
3. Start it **from this folder** so `application.yml` is used:
   ```bash
   cd src/main
   java -jar qa-training-app.jar
   ```
4. Ready when the console shows `Tomcat started on port 8080`.
   Check http://localhost:8080/api/health → `"database":"UP","status":"UP"`.

| What | URL / value |
|---|---|
| Admin App | http://localhost:8080/admin |
| Client App | http://localhost:8080/client |
| Swagger UI | http://localhost:8080/swagger-ui.html |
| Admin account | `admin` / `Admin@123` |
| Client account | `user` / `User@123` |

Clean start: stop the app, run `DROP DATABASE qa_training_app; CREATE DATABASE qa_training_app;`, start again.
