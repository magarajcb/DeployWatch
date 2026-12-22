
import Service from "../models/Service.js";
import HealthCheck from "../models/HealthCheck.js";

const lastChecked = new Map();
let isRunning = false;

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

  const responseTimeMs = Date.now() - startTime;

  await HealthCheck.create({
    service: service._id,
    status,
    statusCode,
    responseTimeMs,
    error: errorMessage,
  });

  await Service.findByIdAndUpdate(service._id, {
    currentStatus: status,
  });

  console.log(`${service.name}: ${status.toUpperCase()}`);
}

async function runMonitoringCycle() {
  if (isRunning) return;

  isRunning = true;

  try {
    const services = await Service.find({ isActive: true });
    const now = Date.now();

    for (const service of services) {
      const previous = lastChecked.get(String(service._id)) || 0;
      const intervalMs = service.intervalSeconds * 1000;

      if (now - previous >= intervalMs) {
        lastChecked.set(String(service._id), now);

        try {
          await checkService(service);
        } catch (error) {
          console.error(
            `Monitoring failed for ${service.name}:`,
            error.message
          );
        }
      }
    }
  } catch (error) {
    console.error("Monitoring cycle failed:", error.message);
  } finally {
    isRunning = false;
  }
}

export function startMonitoring() {
  console.log("DeployWatch monitoring started");

  runMonitoringCycle();
  setInterval(runMonitoringCycle, 1000);
}
