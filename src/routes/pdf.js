import express from 'express';
let router= express.Router();
import { uploadFile } from "../config/cloudinary.js";
import wrapAsync from "../util/wrapAsync.js";
import {upload,query} from "../controller/ragController.js"
 
  

// Upload PDF for RAG ingestion
router.post(
  "/upload-pdf",
  uploadFile.single("file"),
  wrapAsync(upload)
);

router.post("/query",wrapAsync(query))

export default router;