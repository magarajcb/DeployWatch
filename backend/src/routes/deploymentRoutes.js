import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import Deployment from "../models/Deployment.js";
import Service from "../models/Service.js";

const router = express.Router();

const createDeploymentSchema = z.object({
  service: z
    .string()
    .refine((value) => mongoose.isValidObjectId(value), "Valid service ID is required"),
  version: z.string().trim().min(1, "Version is required").max(100),
  deployedAt: z.coerce.date().optional(),
});

router.post("/", async (req, res) => {
  const result = createDeploymentSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: result.error.issues[0].message,
    });
  }

  try {
    const existingService = await Service.findById(result.data.service);
    if (!existingService) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    const deployment = await Deployment.create({
      ...result.data,
      deployedAt: result.data.deployedAt ?? new Date(),
    });

    return res.status(201).json({ success: true, data: deployment });
  } catch (error) {
    console.error("Create deployment error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to record deployment",
    });
  }
});

router.get("/", async (_req, res) => {
  try {
    const deployments = await Deployment.find()
      .populate("service", "name")
      .sort({ deployedAt: -1 });

    return res.status(200).json({ success: true, data: deployments });
  } catch (error) {
    console.error("Get deployments error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch deployments",
    });
  }
});

export default router;
