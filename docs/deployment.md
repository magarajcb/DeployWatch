# Deploying DeployWatch

Deploy the Express API to Render and the Vite dashboard to Netlify. Both services can be created from the same GitHub repository.

## 1. Deploy the API to Render

The repository includes a root-level [`render.yaml`](../render.yaml) Blueprint. In Render, create a new Blueprint Instance and select this repository. Render will use `backend` as the service root, run `npm ci` and `npm start`, and check `GET /api/health`.

Set `MONGODB_URI` to the MongoDB Atlas connection string in Render's environment settings. Keep the database username and password in Render's secret environment variables; do not commit them. Make sure the Atlas network access rules permit connections from Render.

The Blueprint sets `FRONTEND_URL` to the deployed Netlify origin, `https://deploywatch-magaraj.netlify.app`. If you change the Netlify domain, update this value to the exact site origin (no path and no trailing slash), then redeploy the API.

Copy the API's public URL from Render, for example `https://deploywatch-api.onrender.com`. Confirm `https://<render-service>.onrender.com/api/health` returns JSON with `"success": true` before connecting the frontend.

The Blueprint uses Render's free web service plan. Free services can spin down after 15 minutes without inbound traffic. Because the monitoring worker runs in the API process, checks pause while Render has spun the service down and resume after it starts again. Continuous monitoring requires an always-on service plan.

## 2. Deploy the dashboard to Netlify

Create a new Netlify site from the same GitHub repository. The root-level [`netlify.toml`](../netlify.toml) sets the base directory to `frontend`, runs `npm run build`, and publishes `frontend/dist`.

In the Netlify site's environment variables, set:

```text
VITE_API_BASE_URL=https://<render-service>.onrender.com/api
```

Use the actual Render hostname. This is a Vite build-time setting, so trigger a new Netlify deploy after changing it. Once Netlify gives the site its public URL, copy its origin into Render's `FRONTEND_URL` setting as described above.

## 3. Check the deployed app

1. Open the Render health URL and confirm it returns success.
2. Open the Netlify site and confirm its dashboard requests reach the API without a CORS error.
3. Add a service with a reachable HTTP or HTTPS health-check URL and wait for the first check.
4. Record a deployment and confirm it appears in the dashboard.

The project has no user authentication. Use it for the assessment/demo only and do not enter sensitive or private service URLs.
