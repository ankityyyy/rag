import OpenAI from "openai";
import dotenv from "dotenv";

import { User } from "../models/user.js";
import { Product } from "../models/product.js";
import { review as Review } from "../models/review.js";
import { Cart } from "../models/cart.js";

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function runDBQuery(question) {
  try {
 
    // 🔹 Step 1: Ask LLM to convert question → structured query
    const response = await openai.chat.completions.create({
      model: "gpt-4.1-mini",
      response_format: { type: "json_object" }, // ensures valid JSON
      messages: [
        {
          role: "system",
          content: `
You convert user questions into database queries.

Database schema:

users:
- email (string)

products:
-  title (string)
- price (number)
- category (string)

reviews:
- product (string)
- rating (number)
-  comment (string)

carts:
- userId (string)
- productId (string)
- quantity (number)

Allowed operations:
- count
- find

Examples:

User: how many users are in the database
Output:
{
 "collection": "users",
 "operation": "count",
 "filter": {}
}

User: products under 1000
Output:
{
 "collection": "products",
 "operation": "find",
 "filter": { "price": { "$lt": 1000 } }
}

User: reviews of bat
Output:
{
 "collection": "reviews",
 "operation": "find",
 "filter": { "product": "bat" }
}

Rules:
- Return ONLY JSON
- Do not include explanation
- Use only collections defined in schema
`,
        },
        {
          role: "user",
          content: question,
        },
      ],
      max_tokens: 200,
  temperature: 0
    });

    const parsed = JSON.parse(response.choices[0].message.content);

    const { collection, operation, filter = {} } = parsed;

    // 🔹 Step 2: Map collection → Mongoose model
    const models = {
      users: User,
      products: Product,
      reviews: Review,
      carts: Cart,
    };

    const Model = models[collection];

    if (!Model) {
      return { error: "Invalid collection requested" };
    }

    // 🔹 Step 3: Execute safe operations

    if (operation === "count") {
      const count = await Model.countDocuments(filter);
      return { count };
    }

    if (operation === "find") {
      const data = await Model.find(filter)
        .select("-__v")
        .limit(5);

      return data;
    }

    return { error: "Unsupported operation" };

  } catch (err) {
    console.error("❌ DB Agent Error:", err);
    return { error: "Database query failed" };
  }
}