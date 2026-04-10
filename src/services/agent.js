import OpenAI from "openai";
import dotenv from "dotenv";
dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});


export async function decideRoute(question) {

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0,
    max_tokens: 5,
    messages: [
      {
        role: "system",
        content: `
You are a router that decides which knowledge source should answer a user question.

Routes:

pdf → questions about programming, concepts, learning material, or document knowledge.
db → questions about structured database data such as products, prices, users, orders, or records.
memory → questions about personal information the user previously shared (name, preferences, etc).

Examples:

"What is Node.js?" → pdf
"Explain arrow functions" → pdf
"Show all products" → db
"Find user with email test@gmail.com" → db
"My name is Ankit" → memory
"What is my name?" → memory

Return ONLY one word:
pdf
db
memory
`
      },
      {
        role: "user",
        content: question
      }
    ]
  });

  const route = response.choices[0].message.content.trim().toLowerCase();

  console.log("Router raw output:", route);

  return route;
}