import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { startMonitoring } from "./workers/monitorWorker.js";
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`DeployWatch backend running on port ${PORT}`);
      startMonitoring();
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
