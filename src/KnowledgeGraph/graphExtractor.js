import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

export async function extractTriples(text) {

  const completion = await openai.chat.completions.create({
    model: "gpt-4.1-mini",
    messages: [
      {
        role: "system",
        content: `
Extract relationships from the text.

Return JSON array of triples:
[
 { "subject": "", "relation": "", "object": "" }
]

If no relationship exists return [].
`
      },
      {
        role: "user",
        content: text
      }
    ],
    max_tokens: 200,
  temperature: 0
  });

  try {
    return JSON.parse(completion.choices[0].message.content);
  } catch {
    return [];
  }
}