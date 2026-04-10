import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { getText } from "../services/Chunk.js";
import { VectorStore } from "../services/vectorStore.js";
import { EmbeddingService } from "../services/embd.js";
import ExpressError from "../util/ExpressError.js";
import crypto from "crypto";
import llmCall from "../services/lll.js"
import {generateQueries} from "../services/queryGenerator.js"
import {rrfFusion} from "../services/rrf.js"
import {decideRoute} from "../services/agent.js"
import {runDBQuery} from "../services/dbAgent.js"
import { getHistory, addMessage } from "../memory/shortMemory.js";
import { addMemory ,searchMemory} from "../memory/mem0.js";
import { extractTriples } from "../KnowledgeGraph/graphExtractor.js";
import { addFact,queryFacts } from "../KnowledgeGraph/graph.js";





export const upload = async (req, res, next) => {
  

    if (!req.file) {
      return next(new ExpressError("No file uploaded", StatusCodes.BAD_REQUEST));
    }

    const filePath = req.file.path;

    const loader = new PDFLoader(filePath);
    const docs = await loader.load();

    console.log("STEP 1: PDF Loaded");
    console.log("docs.length:", docs.length);

    console.log("Calling getText...");

    const splitDocs = await getText(docs);

    console.log("Returned from getText");

    console.log("STEP 2: Chunking Done");
    console.log("Chunks:", splitDocs.length);

    // -----------------------------
    // Knowledge Graph Extraction
    // -----------------------------

    // const kgDocs = splitDocs.slice(0, 40); // limit chunks for KG
    let index = 0;
    const kgDocs = splitDocs
  .filter(d => d.pageContent.length > 200)
  .slice(0, 40);

    for (let i = 0; i < kgDocs.length; i += 5) {

      console.log("STEP 3: Processing batch", index++);

      const batchText = kgDocs
        .slice(i, i + 5)
        .map(d => d.pageContent)
        .join("\n");

      const triples = await extractTriples(batchText);

      console.log("Triples extracted:", triples);

      for (const t of triples) {

        console.log("Saving fact:", t);

        await addFact(
          t.subject,
          t.relation,
          t.object
        );

      }
    }

    console.log("STEP 3 Finished: KG creation done");

    // -----------------------------
    // Embeddings
    // -----------------------------

    const texts = splitDocs.map(doc => doc.pageContent);

    console.log("STEP 4: Creating embeddings");

    const embeddingService = new EmbeddingService(process.env.OPENAI_API_KEY);

    const embeddings = await embeddingService.createEmbedding(texts);

    console.log("Embeddings created:", embeddings.length);

    // -----------------------------
    // Vector DB
    // -----------------------------

    const documentId = crypto.randomUUID();

    const vectorStore = new VectorStore();

    console.log("STEP 5: Saving to vector DB");

    await vectorStore.addDocuments(splitDocs, embeddings, documentId);

    res.json({
      message: "PDF processed",
      chunks: splitDocs.length,
      embeddings: embeddings.length
    });

 
};


export const query = async (req, res, next) => {
  const { text } = req.body;
  let user_id = "user_1";

  const history = getHistory(user_id);

  // ✅ memory
  const memoriesRaw = await searchMemory(text, user_id);
  console.log("FINAL RAW MEMORY:", JSON.stringify(memoriesRaw));
  console.log("FINAL RAW MEMORY:", memoriesRaw);

  const memories = Array.isArray(memoriesRaw)
    ? memoriesRaw
    : memoriesRaw?.results || memoriesRaw?.data || [];

  const memoryContext = memories
    .map(m => m.memory || m.content || "")
    .join("\n");

  // ✅ KG extraction
  const extractedFacts = await extractTriples(text);

  for (let f of extractedFacts) {
    await addFact(f.subject, f.relation, f.object);
  }

  // routing
  let route = await decideRoute(text);

  if (route === "db") {
    let result = await runDBQuery(text);

    addMessage(user_id, "user", text);
    addMessage(user_id, "assistant", JSON.stringify(result));

    await addMemory([{ role: "user", content: text }], user_id);

    return res.json({ source: "mongodb", result });
  }else if (route === "memory") {

  console.log("Using MEMORY route");


console.log("FINAL MEMORY CONTEXT:\n", memoryContext);
  const answer = await llmCall(
    [], // no RAG
    text,
    history,
    "", // no graph
    memoryContext // 🔥 IMPORTANT
  );

  addMessage(user_id, "user", text);
  addMessage(user_id, "assistant", answer);

  return res.json({
    source: "memory",
    answer
  });
}else{
// ---------- RAG ----------

  const queries = await generateQueries(text);

  // ✅ FIX: DEFINE HERE
  const embeddingService = new EmbeddingService(process.env.OPENAI_API_KEY);
  const vectorStore = new VectorStore();

  const embeddings = await embeddingService.createEmbedding(queries);

  const searchResults = await Promise.all(
    embeddings.map(vec => vectorStore.similaritySearch(vec))
  );

  const fusedResults = rrfFusion(searchResults);

  // KG
  const graphFacts = await queryFacts(text);

  const graphContext = graphFacts
    .map(f => `${f.subject} ${f.relation} ${f.object}`)
    .join("\n");

  const answer = await llmCall(
    fusedResults,
    text,
    history,
    graphContext,
    memoryContext
  );

  addMessage(user_id, "user", text);
  addMessage(user_id, "assistant", answer);

  await addMemory([
    { role: "user", content: text },
    { role: "assistant", content: answer }
  ], user_id);

  res.json({ source: "pdf", answer });
};
}


// export const query = async (req, res, next) => {

//   const { text } = req.body;
// console.log("User question:", text);
//   let user_id=1;

//   // 1️⃣ get short conversation history
//   const history = getHistory(user_id);
//   console.log("History:", history);




//   // 2️⃣ Decide route
//   let route = await decideRoute(text);

//   console.log("Route selected:", route);
//   // ---------- DB ROUTE ----------
//   if (route === "db") {

//     let result = await runDBQuery(text);

//     // store short-term memory
//     addMessage(user_id, "user", text);
//     addMessage(user_id, "assistant", JSON.stringify(result));

//     // store long-term memory
//     await addMemory([
//       { role: "user", content: text }
//     ], user_id);

//     return res.json({
//       source: "mongodb",
//       result
//     });
//   }else{

 

//   // ---------- RAG ROUTE ----------

//   // 3️⃣ Generate multiple queries
//   const queries = await generateQueries(text);
// console.log("Generated queries:", queries);

//   const embeddingService = new EmbeddingService(process.env.OPENAI_API_KEY);

//   const vectorStore = new VectorStore();

//   // 4️⃣ Create embeddings
//   const embeddings = await embeddingService.createEmbedding(queries);
//   console.log("Embeddings:", embeddings.length);

//   // 5️⃣ Vector search
//   const searchResults = await Promise.all(
//     embeddings.map(vec => vectorStore.similaritySearch(vec))
//   );

//   console.log("Search results:", searchResults.length);
//   // 6️⃣ RRF ranking
//   const fusedResults = rrfFusion(searchResults);
//   console.log("Fused results:", fusedResults.length);

//   // 7️⃣ Get graph facts
//   const facts = await queryFacts(text);

//   console.log("Graph facts:", facts);
//   const graphContext = facts
//   .map(f => `${f.subject} ${f.relation} ${f.object}`)
//   .join("\n");

//   // 8️⃣ LLM answer (RAG + Graph + History)
//   const answer = await llmCall(fusedResults, text, history, graphContext);

//   // store short-term memory
//   addMessage(user_id, "user", text);
//   addMessage(user_id, "assistant", answer);

//   // store long-term memory
//   await addMemory([
//     { role: "user", content: text }
//   ], user_id);

//   res.json({
//     message: "query processed",
//     answer
//   });

//    }
// };