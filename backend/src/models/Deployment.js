
import mongoose from "mongoose";

const deploymentSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },

    version: {
      type: String,
      required: true,
      trim: true,
    },

    deployedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Deployment", deploymentSchema);
