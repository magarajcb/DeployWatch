
import express from "express";
import Incident from "../models/Incident.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const incidents = await Incident.find()
      .populate("service", "name url")
      .populate("suspectDeployment")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: incidents,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch incidents",
    });
  }
});

export default router;
