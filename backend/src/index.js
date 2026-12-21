import express from "express"
import "dotenv/config"
const app=express()
const PORT=process.env.PORT || 5000
app.use(express.json())
app.get("api/health",(req,res)=>{
    res.json({
        success:true,
        message:"Backend running succesfully"
    })
})
app.listen(PORT,()=>{
    console.log(`Server running at:${PORT}`)
})