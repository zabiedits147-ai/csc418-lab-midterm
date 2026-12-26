# CSC418 DevOps Lab Project — Assignment Submission Portal (CI/CD Pipeline)

**Student Name:** Muhammad Muzammil Zaman  
**Registration No:** FA23-BSE-051  
**Course:** CSC418 — DevOps  
**GitHub Repository:** `https://github.com/zabiedits147-ai/csc418-lab-midterm`  
**Docker Hub Image:** `muzammilzaman1477/csc418-portal`

---

## Project Overview

This project containerizes a Node.js (Express) **Assignment Submission Portal** and automates its build, testing, image publishing, deployment, and health verification using **Docker**, **Docker Compose**, and a **Jenkins Declarative CI/CD Pipeline** triggered via **GitHub Webhooks**.

### Key Features
- **Web Application:** Express.js portal running on port `5000` with persistent file-based storage mounted at `/data`.
- **Automated Testing:** Jest + Supertest suite (`app.test.js`) with JUnit XML reporting (`jest-junit`).
- **Containerization:** Lightweight `node:22-alpine` Docker image (`Dockerfile`).
- **Multi-Service Orchestration:** `compose.yaml` defining the `portal` service (`assignment-portal`), isolated `tests` service, persistent named volume (`portal-data`), and container health check.
- **CI/CD Automation:** Containerized Jenkins controller (`fa23-bse-051-jenkins-controller`) and custom Docker-enabled Linux agent (`fa23-bse-051-linux`) executing a multi-stage `Jenkinsfile`.

---

## Project Structure

```text
csc418-lab-midterm/
├── app.js               # Express Assignment Submission Portal
├── app.test.js          # Automated Jest + Supertest test suite (3 tests)
├── package.json         # Dependencies and test/start scripts
├── Dockerfile           # Application container image definition
├── compose.yaml         # Docker Compose services, volume, and healthcheck
├── Jenkinsfile          # Declarative CI/CD pipeline definition
└── README.md            # Project documentation
```

---

## Running with Docker

### Build the Image
```bash
docker build -t csc418-portal:latest .
```

### Run Automated Tests Inside Docker
```bash
docker run --rm csc418-portal:latest npm test
```

### Run the Portal Container
```bash
docker run -d --name assignment-portal -p 5000:5000 -v portal-data:/data csc418-portal:latest
```
Access the portal at: `http://localhost:5000`

---

## Running with Docker Compose & Data Persistence

### Start the Portal
```bash
docker compose up -d
docker compose ps
```
Verify that `assignment-portal` reports `Up ... (healthy)`.

### Run Tests via Docker Compose
```bash
docker compose run --rm tests
```

### Persistence Verification
- **Preserve Data (`docker compose down`):** Stops and removes containers while keeping the named volume (`csc418-lab-midterm_portal-data`) and all saved submissions intact.
  ```bash
  docker compose down
  docker compose up -d
  ```
- **Reset Data (`docker compose down -v`):** Removes containers **and** deletes the named volume, clearing all saved submissions.
  ```bash
  docker compose down -v
  docker compose up -d
  ```
- **Inspect Persistent Volume:**
  ```bash
  docker volume ls
  docker volume inspect csc418-lab-midterm_portal-data
  ```

---

## Jenkins CI/CD Pipeline Setup

- **Jenkins Job:** `muzammil-zaman-ci` configured with **Pipeline script from SCM** (`Git`, branch `*/main`, script path `Jenkinsfile`).
- **Execution Agent:** Custom Docker-enabled Linux agent (`fa23-bse-051-linux`) with access to the host Docker daemon.
- **Automated Triggers:** Configured with **GitHub hook trigger for GITScm polling**, exposed via `ngrok` to receive GitHub Webhook push events (`HTTP 200`).
- **Secure Credentials:** Docker Hub credentials (`muzammilzaman1477` + Personal Access Token) stored securely in Jenkins Credentials Store under ID `dockerhub-creds` and injected at runtime via `withCredentials`.

### Pipeline Stages
1. **Check Docker:** Verifies `docker version` and `docker compose version` on the agent.
2. **Build:** Builds the Docker image tagged with the Git commit SHA and `latest`.
3. **Test with Docker:** Runs Jest tests inside a fresh container and exports `junit-docker.xml`.
4. **Test with Compose:** Runs the Compose `tests` service and exports `junit-compose.xml`.
5. **Push to Docker Hub *(Bonus 1)*:** Authenticates with `dockerhub-creds` and pushes the verified image to `muzammilzaman1477/csc418-portal`.
6. **Deploy:** Redeploys the `assignment-portal` service via `docker compose up -d`.
7. **Health Check *(Bonus 2)*:** Verifies that `assignment-portal` reaches a `(healthy)` state and responds over HTTP.
8. **Post-Build Reporting & Cleanup:** Publishes combined JUnit test reports (6/6 tests) to Jenkins and removes temporary test containers in `post { always }`.

---

## End-to-End Workflow Verification (Pass → Fail → Fix)

1. **Passing Build:** Valid commit passes all 6/6 tests (Docker + Compose), pushes the commit-tagged image to Docker Hub, deploys the portal, and passes the health check.
2. **Failing Build (Defect Introduced):** Pushing an intentional test failure halts the pipeline at **Test with Docker**, automatically skipping **Push to Docker Hub**, **Deploy**, and **Health Check**.
3. **Recovery Build (Defect Fixed):** Fixing the defect and pushing restores a green build, publishes the updated image, and cleanly redeploys the portal with persistent submissions intact.