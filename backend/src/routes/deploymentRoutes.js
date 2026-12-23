
import express from "express";
import mongoose from "mongoose";
import Deployment from "../models/Deployment.js";
import Service from "../models/Service.js";

const router = express.Router();

// Record a deployment
router.post("/", async (req, res) => {
  try {
    const { service, version, deployedAt } = req.body;

    if (
      !mongoose.isValidObjectId(service) ||
      typeof version !== "string" ||
      !version.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid service ID and version are required",
      });
    }

    const existingService = await Service.findById(service);

    if (!existingService) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    const deployment = await Deployment.create({
      service,
      version: version.trim(),
      deployedAt: deployedAt || new Date(),
    });

    res.status(201).json({
      success: true,
      data: deployment,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// List deployments
router.get("/", async (req, res) => {
  try {
    const deployments = await Deployment.find()
      .populate("service", "name")
      .sort({ deployedAt: -1 });

    res.json({
      success: true,
      data: deployments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch deployments",
    });
  }
});

export default router;
