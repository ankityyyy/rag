import OpenAI from "openai";
import dotenv from "dotenv";
dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

//  const llmCall = async (context, question) => {

//   const formattedContext = context
//     .map(doc => doc.payload.text)
//     .join("\n\n");

//   const completion = await openai.chat.completions.create({
//     model: "gpt-4.1-mini",
//     messages: [
//       {
//         role: "system",
//          content: `
// Use the context to answer the question.

// You may paraphrase or infer from the context.

// Keep the answer concise.

// If the context does not contain enough information, say "I don't know".
// `,
//       },
//       {
//         role: "user",
//         content: `Context:\n${formattedContext}\n\nQuestion: ${question}`,
//       },
//     ],
//   });

//   return completion.choices[0].message.content;

// };

// export default llmCall;

// const llmCall = async (context, question, history = []) => {

//   const formattedContext = context
//     .map(doc => doc.payload.text)
//     .join("\n\n");

//   const messages = [
//     {
//       role: "system",
//       content: `
// Use the context to answer the question.

// You may paraphrase or infer from the context.

// Keep the answer concise.

// If the context does not contain enough information, say "I don't know".
// `
//     },

//     ...history,

//     {
//       role: "user",
//       content: `Context:\n${formattedContext}\n\nQuestion: ${question}`
//     }
//   ];

//   const completion = await openai.chat.completions.create({
//     model: "gpt-4.1-mini",
//     messages
//   });

//   return completion.choices[0].message.content;

// };

// export default llmCall;
const llmCall = async (
  context,
  question,
  history = [],
  graphContext = "",
  memoryContext = ""
) => {

  const formattedContext = context
    .map(doc => doc.payload?.text || "")
    .join("\n\n");

  const messages = [
    {
      role: "system",
      content: `
You are an AI assistant that answers questions using multiple knowledge sources.

Priority Order (VERY IMPORTANT):
1. User Memory (highest priority)
2. Graph Facts
3. Document Context
4. Conversation History

Instructions:
- ALWAYS check User Memory first for answers.
- If the answer exists in User Memory → MUST use it.
- Do NOT ignore memory even if other sources are empty.
- Use Graph Facts for relationships if available.
- Use Document Context for explanations.
- Use Conversation History for follow-ups.

Rules:
- If answer is found in ANY source → answer it.
- Only say "I don't know" if answer is NOT in memory, graph, or documents.
- Keep answers short and clear.
`
    },

    ...history,

    {
      role: "user",
      content: `
User Memory:
${memoryContext || "No memory available"}

Graph Facts:
${graphContext || "No graph data"}

Document Context:
${formattedContext || "No documents"}

IMPORTANT:
- If answer is in User Memory, use it directly.

Question:
${question}
`
    }
  ];

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages,
    max_tokens: 300,
    temperature: 0.2
  });

  return completion.choices[0].message.content;
};

export default llmCall;