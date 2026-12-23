import express from "express";
import { z } from "zod";
import Service from "../models/Service.js";

const router = express.Router();

const createServiceSchema = z.object({
  name: z
    .string({ error: "Service name is required" })
    .trim()
    .min(1, "Service name is required")
    .max(100),
  url: z
    .string({ error: "Health-check URL is required" })
    .trim()
    .url("Enter a valid URL")
    .max(2048)
    .refine((value) => {
      try {
        const parsedUrl = new URL(value);
        return (
          ["http:", "https:"].includes(parsedUrl.protocol) &&
          !parsedUrl.username &&
          !parsedUrl.password
        );
      } catch {
        return false;
      }
    }, "URL must use HTTP or HTTPS and cannot contain credentials"),
  intervalSeconds: z.coerce.number().int().min(5).max(3600).optional(),
});

router.post("/", async (req, res) => {
  const result = createServiceSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: result.error.issues[0].message,
    });
  }

  try {
    const service = await Service.create(result.data);
    return res.status(201).json({
      success: true,
      message: "Service registered",
      data: service,
    });
  } catch (error) {
    console.error("Create service error:", error.message);
    if (error.name === "ValidationError") {
      return res.status(400).json({ success: false, message: error.message });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to register service",
    });
  }
});

router.get("/", async (_req, res) => {
  try {
    const services = await Service.find().sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: services.length,
      data: services,
    });
  } catch (error) {
    console.error("Get services error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch services",
    });
  }
});

export default router;
