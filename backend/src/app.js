import express from "express";
import cors from "cors";
import helmet from "helmet";
import serviceRoutes from "./routes/serviceRoutes.js";
import incidentRoutes from "./routes/incidentRoutes.js";
import deploymentRoutes from "./routes/deploymentRoutes.js";

const app = express();
const allowedOrigins = [
  process.env.FRONTEND_URL,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
].filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(helmet());
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "DeployWatch backend server running",
  });
});

app.use("/api/services", serviceRoutes);
app.use("/api/incidents", incidentRoutes);
app.use("/api/deployments", deploymentRoutes);

app.use((_req, res) => {
  res.status(404).json({ success: false, message: "API route not found" });
});

app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Request body must contain valid JSON",
    });
  }

  console.error("Unhandled API error:", error.message);
  return res.status(error.status || 500).json({
    success: false,
    message: "Request could not be completed",
  });
});

export default app;
