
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
      minlength: 1,
      maxlength: 100,
    },

    deployedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

deploymentSchema.index({ service: 1, deployedAt: -1 });

export default mongoose.model("Deployment", deploymentSchema);
