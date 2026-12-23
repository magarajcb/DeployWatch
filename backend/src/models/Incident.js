import mongoose from "mongoose"
import Service from "./Service"
const incidentSchema =new mongoose.Schema({
    service:{
      type:mongoose.Schema.Types.ObjectId,
      ref:Service,
      required:true  
    },
    status:{
        type:String,
        enum:["open","solved"],
        default:"open"
    },startedAt: {
      type: Date,
      default: Date.now,
    },

    resolvedAt: {
      type: Date,
      default: null,
    },
    suspectDeployment:{
      type: mongoose.Schema.Types.ObjectId,
      ref: "Deployment",
      default: null,
    },
}, { timestamps: true })
export default mongoose.model("Incident", incidentSchema);