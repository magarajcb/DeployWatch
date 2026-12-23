import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
    },
    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
    },
    intervalSeconds: {
      type: Number,
      default: 10,
      min: 5,
      max: 3600,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    currentStatus: {
      type: String,
      enum: ["unknown", "up", "down"],
      default: "unknown",
    },
  },
  { timestamps: true },
);

export default mongoose.model("Service", serviceSchema);
