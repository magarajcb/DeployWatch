# DeployWatch

DeployWatch is a small MERN application for monitoring HTTP services, recording deployments, and reviewing incidents. A background worker records health checks, opens an incident after three consecutive failed checks, and resolves it when a later check succeeds. A recent deployment is attached as a possible correlation; it does not prove that the deployment caused the incident.

## Features

- Register HTTP or HTTPS health-check URLs and choose a polling interval through the API.
- View service state, healthy/down counts, and open incidents in a React dashboard.
- Store response codes, response times, and check errors in MongoDB.
- Open an incident after three consecutive failed checks and record its recovery time.
- Record deployment versions and show the latest deployment before an incident as a possible correlation.
- Refresh dashboard data automatically every five seconds.

## Technology and architecture

- **Frontend:** React 19 and Vite
- **Backend:** Node.js 22+, Express 5, Mongoose, Zod, and the built-in Fetch API
- **Database:** MongoDB local or Atlas
- **API checks:** Vitest and Supertest, with model mocks so the suite does not need a database

```text
React dashboard (Vite :5173)
      | HTTP / JSON
      v
Express API (:5000) ---- MongoDB
      ^                      ^
      |                      |
      +--- monitor worker ---+
           (health checks, incidents, deployment correlation)
```

The backend is split into route handlers, Mongoose models, database configuration, and a monitoring worker. The frontend is a single-page dashboard that reads and updates those APIs.

## Requirements

- Node.js 22 or newer and npm
- A running MongoDB instance, or a MongoDB Atlas connection string

## Setup and run

Open two PowerShell windows from the project root.

### Backend

```powershell
cd backend
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Edit `backend/.env` if MongoDB is not available at the local default:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/deploywatch
FRONTEND_URL=http://localhost:5173
```

For Atlas, replace `MONGODB_URI` with the connection string from your own cluster. Keep credentials private and do not commit `.env`.

Start the API and monitor worker:

```powershell
npm start
```

The backend is available at `http://localhost:5000`. Its health endpoint is `http://localhost:5000/api/health`.

### Frontend

```powershell
cd frontend
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Open the Vite URL printed in the terminal, normally `http://localhost:5173`. Set `VITE_API_BASE_URL` in `frontend/.env` if the API runs at a different address. The backend's `FRONTEND_URL` must match the browser origin when using a custom frontend host.

## Demo workflow

1. Add a service and its HTTP or HTTPS health endpoint. For a local check, use `http://localhost:5000/api/health` after the backend has started.
2. Wait for the next check; its status changes from `unknown` to `up` or `down`.
3. Record a deployment with a service and version such as `v1.0.1`.
4. If a service returns an error for three consecutive checks, an incident opens. When it responds successfully again, the incident is marked resolved.
5. Review the incident and its recent deployment correlation in the dashboard.

The worker uses each service's `intervalSeconds` (10 seconds by default, minimum 5 seconds). Register only URLs you trust: the worker makes outbound requests to them. DeployWatch has no user authentication; use demo data and avoid entering private service URLs.

## Deployment

| Component | Link |
| --- | --- |
| Frontend dashboard | [deploywatch-magaraj.netlify.app](https://deploywatch-magaraj.netlify.app) |
| Backend health check | [deploywatch-wokm.onrender.com/api/health](https://deploywatch-wokm.onrender.com/api/health) |
| Source repository | [magarajcb/DeployWatch](https://github.com/magarajcb/DeployWatch) |

The app is configured for **Render** (Express API) and **Netlify** (Vite dashboard). See the [deployment guide](docs/deployment.md) for setup, environment variables, and post-deploy checks. The Render configuration selects its free plan; monitoring pauses while a free service is spun down. An always-on plan is required for continuous checks.

## API

All responses are JSON.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Backend readiness |
| GET | `/api/services` | List monitored services |
| POST | `/api/services` | Register a service (`name`, `url`, optional `intervalSeconds`) |
| GET | `/api/incidents` | List incidents with service and deployment details |
| GET | `/api/deployments` | List deployments with service names |
| POST | `/api/deployments` | Record a deployment (`service`, `version`, optional `deployedAt`) |

URLs must use HTTP or HTTPS. Service names and deployment versions are required; intervals must be whole numbers from 5 to 3600 seconds.

## Checks

Run the backend workflow tests and frontend static checks from their folders:

```powershell
cd backend
npm test

cd ..\frontend
npm run lint
npm run build
```

The backend tests cover CORS preflight, service input validation and creation, deployment validation and creation, and the monitor's outage/recovery behavior. They use mocked models; they do not replace a live MongoDB demonstration.

## Screenshots and demo

Follow the demo workflow above to see service monitoring, incident recovery, and deployment history in the browser.

### Dashboard

This capture shows monitored service statuses and the deployment form.

![DeployWatch monitored services and deployment form](docs/screenshots/dashboard-services.png)

### CORS debugging

This early development capture shows the browser CORS error that was fixed in the backend configuration. A preflight regression check now covers the local Vite origin.

![Early CORS diagnostic from local development](docs/screenshots/cors-debug-before-fix.png)

## Code0 development notes

Code0's Git Tree was used to navigate repository history and locate the related changes below. I independently inspected the code and reran the checks. The [full Code0 activity log](docs/code0-usage.md) records how Code0 helped, the independent verification, each outcome, and the unsuccessful Chat connection attempt.

| Activity | Code0 contribution | Independent verification and result |
| --- | --- | --- |
| Service schema (`6ca757e`) | Located the schema change and the `Service` model. | Checked Mongoose defaults and interval constraints; the default interval is 10 seconds and values below 5 are rejected. |
| Service registration API (`b702b19`) | Located the route change following the schema work. | Supertest cases cover HTTP/HTTPS creation and reject missing fields, malformed URLs, unsupported protocols, and invalid intervals. |
| Monitoring worker (`c572337`, `34f712e`) | Compared the worker and health-check changes in Git Tree to trace where monitoring starts. | Reviewed startup order and tested the three-failure incident threshold and recovery path with mocked persistence. |

## Known limitations

- There is no authentication or role management; keep this assessment app on a trusted network.
- The worker runs inside the API process, so monitoring stops when that process stops and does not coordinate multiple backend replicas.
- Incident/deployment timing shows a possible relationship, not causation.
- The test suite mocks MongoDB models; persistence against a live MongoDB server is covered by the manual demo workflow.
