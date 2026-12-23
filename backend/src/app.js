import express from "express"
import cors from "cors"
import helmet from "helmet"
import serviceRoutes from "./routes/serviceRoutes.js";
import incidentRoutes from "./routes/incidentRoutes.js";
import deploymentRoutes from "./routes/deploymentRoutes.js";
const app=express()
app.use(express.json())
app.get("/api/health",(req,res)=>{
    res.status(200).json({
        success:true,
        message:"Deploy Watch backend server running"
    })
})
app.use("/api/services",serviceRoutes)
app.use("/api/incidents", incidentRoutes);
app.use("/api/deployments", deploymentRoutes);
export default app