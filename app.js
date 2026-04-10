import express from "express";
import mongoose from "mongoose";
const app=express();
import dotenv from "dotenv";
dotenv.config();
import { StatusCodes } from "http-status-codes";
import ExpressError from "./src/util/ExpressError.js";
import {VectorStore} from "./src/services/vectorStore.js"
import ragRoute from "./src/routes/pdf.js"

const port = process.env.PORT || 6000;   


async function Main(){
      try{
          await mongoose.connect(process.env.ATLASDB_URL, {
            dbName: "test",   
          });
            console.log("Connection successful");
            console.log("✅ Connected DB:", mongoose.connection.name);
      }catch(err){
           console.log("MongoDB Connection Error",err);
      }
 }
 
 Main()
 




app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const startDb=new VectorStore();

startDb.createCollection()

app.use("/v1",ragRoute)

app.use((req,res, next)=>{
  next(new ExpressError("page not found",StatusCodes.BAD_REQUEST))
})

app.use((err, req, res, next) => {
    console.log("ERROR:", err);
    const statusCode = err.statusCode || 500;
    const message = err.message || "Something went wrong";
    res.status(statusCode).json({ message });
  });


app.listen(port, () => {
      console.log("🚀 Server running on port 5000");
    });