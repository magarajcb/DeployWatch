import Service from "../models/Service.js";
import HealthCheck from "../models/HealthCheck.js";
import Incident from "../models/Incident.js";
import Deployment from "../models/Deployment.js";
const lastChecked=new Map();
let isRunning=false;
async function checkService(service){
    const startTime=Date.now()
    let status="down"
   let statusCode = null;
let errorMessage=null
try{
    const response=await fetch(service.url,{
        method:"GET",
        signal:AbortSignal.timeout(5000),
        redirect:"error"
        })
        statusCode=response.status;
        if(response.ok){
            status="up"
        }else{
            errorMessage=`HTTP ${response.status}` 
        }
}catch(error){
    errorMessage = error.message;
}
const responseTimeMs=Date.now()-startTime;
await HealthCheck.create({
    service: service._id,
    status,
    statusCode,
    responseTimeMs,
    error: errorMessage,
})
await Service.findByIdAndUpdate(service._id,{
    currentStatus:status
})
const openIncident=await Incident.findOne({
    service:service._id,
    status:"open"
})
if(status="up"){
     openIncident.status = "resolved";
      openIncident.resolvedAt = new Date();

      await openIncident.save();

      console.log(`RECOVERED: ${service.name}`);
}else if (!openIncident) {
    // Get the latest three health checks
    const recentChecks = await HealthCheck.find({
      service: service._id,
    })
      .sort({ createdAt: -1, _id: -1 })
      .limit(3);

    const threeFailures =
      recentChecks.length === 3 &&
      recentChecks.every((check) => check.status === "down");

   if (threeFailures) {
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
  }
console.log(`${service.name}: ${status.toUpperCase()}`);
}

async function runMonitoringCycle() {
  if (isRunning) return;

  isRunning = true;

  try {
    const services = await Service.find({ isActive: true });
    const now = Date.now();

    for (const service of services) {
      const id = String(service._id);
      const previous = lastChecked.get(id) || 0;
      const intervalMs = service.intervalSeconds * 1000;

      if (now - previous >= intervalMs) {
        lastChecked.set(id, now);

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