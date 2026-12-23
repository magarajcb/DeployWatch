# DeployWatch
### Real-Time Service Monitoring, Incident Detection & Deployment Correlation

**DeployWatch** is a MERN-stack application designed to help development teams monitor service availability, automatically detect outages, track incidents, and identify deployments that may be associated with failures.

Instead of simply reporting that a service is down, DeployWatch aims to answer four important questions:

- **What failed?** — Identify the affected service and HTTP error.
- **When did it fail?** — Record the first observed failure and incident detection time.
- **What changed before the failure?** — Identify a potentially related deployment or commit.
- **When did it recover?** — Track recovery events and incident duration.

> **Important:** DeployWatch identifies temporal correlations between deployments and incidents. It does not prove that a deployment caused an outage.

## 1. Problem Statement

Modern applications depend on APIs and services that must remain available. However, small development teams may lack dedicated monitoring and incident management infrastructure.

When a service fails, developers often need to manually investigate:

- Whether the service is currently available.
- When the failure first occurred.
- What HTTP errors were returned.
- Whether a recent deployment preceded the failure.
- How long the service remained unavailable.

This process can delay incident detection and recovery.

**DeployWatch addresses this problem by combining service health monitoring, automatic incident detection, deployment tracking, and recovery timelines in a single application.**

## 2. Project Objectives

1. Monitor registered HTTP services automatically.
2. Detect repeated health-check failures.
3. Create incidents without manual intervention.
4. Record deployment metadata and commit information.
5. Correlate incidents with recent deployments.
6. Maintain incident timelines and recovery information.
7. Present monitoring data in a dashboard.

## 3. Running the backend

The backend registers and lists HTTP services, polls active services, records
health checks, opens an incident after three consecutive failures, resolves
it after recovery, and records deployments for incident correlation. The
React dashboard remains to be built.

Use Node.js 22 or newer and a running MongoDB instance. In PowerShell, run
the following from the repository root.

```powershell
cd backend
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm test
npm start
```

The example uses a local MongoDB database. For Atlas, set `MONGODB_URI` in
`backend/.env` before starting the server. The default port is 5000.

### Local demonstration

Use a second PowerShell window and a fresh local database. The example
registers the API's own health endpoint so the worker can check it locally.

```powershell
$base = 'http://localhost:5000/api'
Invoke-RestMethod "$base/health"
$body = @{ name = 'Local health'; url = "$base/health"; intervalSeconds = 5 }
Invoke-RestMethod "$base/services" -Method Post -ContentType 'application/json' -Body ($body | ConvertTo-Json)
Start-Sleep -Seconds 6
(Invoke-RestMethod "$base/services").data | Select-Object name, currentStatus
```

The new service starts as `unknown`. After a successful check it should show
`up`. Each POST creates a new record. Only register trusted URLs for this
local demo because the worker makes outbound requests to them.

## 4. Development review with Code0

CodeZero's Git Tree helped locate the changes for three reviews. Codex
operated the extension and ran the independent checks below. The commit
references identify the original changes reviewed during this work.

| Activity | What Code0 helped locate | Independent check and outcome |
| --- | --- | --- |
| Service schema | Commit `6ca757e` narrowed the fix to `Service.js`. | Checked the diff and ran Mongoose validation. An omitted interval defaults to 10 seconds, 5 passes and 4 fails. |
| Registration API | Commit `b702b19` identified the route change that followed the schema fix. | Reviewed the protocol check and tested the Express route with Supertest. HTTP and HTTPS returned 201. Empty, malformed and FTP URLs returned 400 before any save. |
| Worker startup | Comparing the file lists of `c572337` and `34f712e` showed the worker implementation landed separately from the health-check schema. The later commit changed only the worker. | Traced the entry point and found no call to `startMonitoring()`. Added it to the listening callback and verified it runs once after database connection and server readiness. |

The tests in `backend/test` use real schema validation and simulated database
writes. The startup test mocks the database connection, listener and worker.
Incident thresholds and live database persistence still need integration tests.
