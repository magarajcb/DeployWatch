# DeployWatch frontend

This folder contains the React/Vite dashboard. Follow the full setup guide in [`../readme.md`](../readme.md). Start the backend first, then run:

```powershell
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

The dashboard uses `VITE_API_BASE_URL` from `.env`, defaulting to `http://localhost:5000/api`.
