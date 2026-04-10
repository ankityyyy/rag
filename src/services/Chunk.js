// import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

export const getText = async (docs) => {

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,          // 🔥 bigger = keeps full idea
    chunkOverlap: 150,       // 🔥 overlap to not lose definition
    separators: [
      "\n\n",   // paragraph
      "\n",     // line
      ". ",     // sentence
      " ",      // word
    ],
  });

  const splitDocs = await splitter.splitDocuments(docs);
  console.log(splitDocs[0].pageContent);

  return splitDocs;
};