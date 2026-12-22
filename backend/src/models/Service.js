import mongoose from "mongoose"
const ServiceSchema=new mongoose.Schema({
    name:{
        type:String,
        required:true,
        trim:true
    },
    url:{
        type:String,
        required:true,
        trim:true
    },
    intervalSeconds:{
        type:Number,
        default:10,
        min:5
    },
    isActive:{
        type:Boolean,
        default:true
    },
    currentStatus:{
        type:String,
        enum:["unknown","up","down"],
        default:"unknown"
    },
},{
    timestamps:true
})
const Service=mongoose.model("Service",ServiceSchema)
export default Service
