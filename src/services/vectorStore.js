// export class verctorStore{

//      constructor(){
//           this.store=[];
//      }


//       addDocuments=(chunk,embedding)=>{
//           for(let i=0;i<chunk.length;i++){
//                this.store.push({
//                      text:chunk[i].pageContent,
//         embedding: embedding[i],
//         metadata: chunk[i].metadata
//                })
//           }

//            return this.store.length;
//       }

     
// }




import { QdrantClient } from "@qdrant/js-client-rest";
import crypto from "crypto";

export class VectorStore {

  constructor() {
    this.client = new QdrantClient({
      url: "http://localhost:6333"
    });

    this.collection = "pdf1_docs";
  }

  // =====================================================
  // 🔹 CREATE COLLECTION
  // =====================================================

  async createCollection() {
  try {

    const collections = await this.client.getCollections();

    const exists = collections.collections.some(
      (c) => c.name === this.collection
    );

    if (!exists) {

      await this.client.createCollection(this.collection, {
        vectors: {
          size: 1536,
          distance: "Cosine"
        }
      });

      console.log(`✅ Collection created: ${this.collection}`);

    } else {

      console.log(`📦 Collection already exists: ${this.collection}`);

    }

  } catch (err) {
    console.error("❌ Qdrant error:", err);
  }
}
  // =====================================================
  // 🔹 ADD DOCUMENTS
  // =====================================================

  async addDocuments(chunks, embeddings,documentId) {

    const points = chunks.map((chunk, index) => ({
      id: crypto.randomUUID(),

      vector: embeddings[index],

      payload: {
        text: chunk.pageContent,
        metadata: chunk.metadata,
        documentId
      }

    }));


    await this.client.upsert(this.collection, {
      points: points
    });

    return points.length;

  }

  //similaritySearch
  async similaritySearch(queryVector, limit = 3) {

  const result = await this.client.search(this.collection, {
    vector: queryVector,
    limit: limit
  });

  return result;

}

}