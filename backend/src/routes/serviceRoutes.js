import express from "express"
import Service from "../models/Service.js"
const router=express.Router();
router.post("/",async (req,res)=>{
    try{
        const{name,url,intervalSeconds}=req.body ?? {};
        if(!name || !url){
            return res.status(400).json({
                success:false,
                message:"name and URL required"
            })
        }
        let parsedUrl;
        try{
            parsedUrl=new URL(url)
        }
        catch{
            return res.status(400).json({
                success:false,
                message:"INVALID URL"
            })
        }
        if(!["http:","https:"].includes(parsedUrl.protocol)){
            return res.status(400).json({
                success:false,
                message:"Invalid protocol"
            })
        }
        const service=await Service.create({
            name,
            url,
            intervalSeconds
        })
        return res.status(201).json({
            success:true,
            message:"Service registered",
            data:service
        })
    }catch(error){
         console.error("Create service error:", error.message);
         if(error.name==="ValidationError"){
            return res.status(400).json({
                success:false,
                message:error.message
            })
         }
         return res.status(500).json({
      success: false,
      message: "Failed to register service",
    });

    }
})
router.get("/",async(req,res)=>{
    try{
        const services=await Service.find().sort({createdAt:-1})
        return res.status(200).json({
            success:true,
            count:services.length,
            data:services
        })
    }catch(error){
         console.error("Get services error:", error.message);
          return res.status(500).json({
      success: false,
      message: "Failed to fetch services",
    });
    }
})
export default router
