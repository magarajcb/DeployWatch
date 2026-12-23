import Deployment from "../models/Deployment.js";
import HealthCheck from "../models/HealthCheck.js";
import Incident from "../models/Incident.js";
import Service from "../models/Service.js";

const lastChecked = new Map();
let isRunning = false;
let monitoringTimer = null;

async function checkService(service) {
  const startTime = Date.now();

  let status = "down";
  let statusCode = null;
  let errorMessage = null;

  try {
    const response = await fetch(service.url, {
      method: "GET",
      signal: AbortSignal.timeout(5000),
      redirect: "error",
    });

    statusCode = response.status;
    if (response.ok) {
      status = "up";
    } else {
      errorMessage = `HTTP ${response.status}`;
    }
  } catch (error) {
    errorMessage = error.message;
  }

  await HealthCheck.create({
    service: service._id,
    status,
    statusCode,
    responseTimeMs: Date.now() - startTime,
    error: errorMessage,
  });

  await Service.findByIdAndUpdate(service._id, { currentStatus: status });
  await updateIncident(service, status);

  console.log(`${service.name}: ${status.toUpperCase()}`);
}

async function updateIncident(service, status) {
  const openIncident = await Incident.findOne({
    service: service._id,
    status: "open",
  });

  if (status === "up") {
    if (openIncident) {
      openIncident.status = "resolved";
      openIncident.resolvedAt = new Date();
      await openIncident.save();
      console.log(`INCIDENT RESOLVED: ${service.name}`);
    }
    return;
  }

  if (openIncident) return;

  const recentChecks = await HealthCheck.find({ service: service._id })
    .sort({ createdAt: -1, _id: -1 })
    .limit(3);

  const hasThreeConsecutiveFailures =
    recentChecks.length === 3 &&
    recentChecks.every((check) => check.status === "down");

  if (!hasThreeConsecutiveFailures) return;

  const incidentTime = new Date();
  const suspectDeployment = await Deployment.findOne({
    service: service._id,
    deployedAt: { $lte: incidentTime },
  }).sort({ deployedAt: -1 });

  await Incident.create({
    service: service._id,
    status: "open",
    startedAt: incidentTime,
    suspectDeployment: suspectDeployment?._id ?? null,
  });

  console.log(`INCIDENT OPENED: ${service.name}`);
}

export async function runMonitoringCycle() {
  if (isRunning) return;

  isRunning = true;

  try {
    const services = await Service.find({ isActive: true });
    const now = Date.now();

    for (const service of services) {
      const id = String(service._id);
      const previous = lastChecked.get(id) || 0;
      const intervalMs = service.intervalSeconds * 1000;

      if (now - previous < intervalMs) continue;
      lastChecked.set(id, now);

      try {
        await checkService(service);
      } catch (error) {
        console.error(`Monitoring failed for ${service.name}:`, error.message);
      }
    }
  } catch (error) {
    console.error("Monitoring cycle failed:", error.message);
  } finally {
    isRunning = false;
  }
}

export function startMonitoring() {
  if (monitoringTimer) return;

  console.log("DeployWatch monitoring started");

  void runMonitoringCycle();
  monitoringTimer = setInterval(() => {
    void runMonitoringCycle();
  }, 1000);
}
