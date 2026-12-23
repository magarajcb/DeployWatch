
import mongoose from "mongoose";

const healthCheckSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },

    status: {
      type: String,
      enum: ["up", "down"],
      required: true,
    },

    statusCode: {
      type: Number,
      default: null,
    },

    responseTimeMs: {
      type: Number,
      default: null,
    },

    error: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

healthCheckSchema.index({ service: 1, createdAt: -1 });

const HealthCheck = mongoose.model("HealthCheck", healthCheckSchema);

export default HealthCheck;
