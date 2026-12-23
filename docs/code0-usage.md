# Code0 development activity log

This log records how Code0 was used during development of DeployWatch, what I checked independently, and the result. Code0's Git Tree helped me navigate repository history and locate the relevant files. I reviewed the implementation and verified the behavior locally instead of treating Code0's context as proof that the code worked.

## Development activities

### 1. Service schema and monitoring interval

- **Code0 use:** Used Git Tree to locate the `Service` model change in commit `6ca757e` and understand where service defaults and constraints are defined.
- **Independent check:** Inspected `backend/src/models/Service.js` and added Mongoose validation checks in `backend/test/serviceModel.test.js`.
- **Outcome:** A new service defaults to a 10-second interval and an `unknown` status. Mongoose rejects an interval below 5 seconds; the API also caps the interval at 3600 seconds.

### 2. Service registration API

- **Code0 use:** Used Git Tree to locate the service registration route change in commit `b702b19` and trace it from the model to the API.
- **Independent check:** Added Supertest coverage for HTTP and HTTPS registration, missing fields, malformed URLs, unsupported protocols, invalid intervals, and the local Vite CORS preflight.
- **Outcome:** Valid HTTP and HTTPS service URLs return `201`. Invalid input returns a JSON `400` response before a database write.

### 3. Monitoring worker and incident recovery

- **Code0 use:** Compared the worker and health-check changes in commits `c572337` and `34f712e` in Git Tree to trace how monitoring is started and which models it updates.
- **Independent check:** Inspected `backend/src/index.js` to confirm monitoring starts after the database connection and HTTP listener are ready. Added worker tests using mocked persistence for the failure threshold and recovery behavior.
- **Outcome:** The worker records failed health checks, opens an incident after three consecutive failures, associates the latest prior deployment as a possible correlation, and resolves the incident after a successful check.

## Local verification

The independent backend suite passed with **18 tests**. Frontend lint and the production build also passed. The worker and route tests mock MongoDB models, so they verify application logic without replacing a live database demonstration.

## Code0 Chat connection note

Code0 Chat was attempted for a repository status question, but the extension reported that its `code0-ide` MCP server was absent and that the selected Copilot CLI was unavailable. That attempt did not produce an answer or code and is not counted as one of the development activities above.
