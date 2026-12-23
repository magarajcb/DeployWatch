import mongoose from "mongoose";

const incidentSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },
    status: {
      type: String,
      enum: ["open", "resolved"],
      default: "open",
      required: true,
    },
    startedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    suspectDeployment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Deployment",
      default: null,
    },
  },
  { timestamps: true }
);

incidentSchema.index({ service: 1, status: 1, startedAt: -1 });

const Incident = mongoose.model("Incident", incidentSchema);

export default Incident;
