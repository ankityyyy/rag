// import neo4j from "neo4j-driver";
// import dotenv from "dotenv";
// dotenv.config();

// // Use NEO4J_URI from Aura
// const driver = neo4j.driver(
//   process.env.NEO4J_URI,
//   neo4j.auth.basic(process.env.NEO4J_USERNAME, process.env.NEO4J_PASSWORD)
// );

// const session = driver.session({ database: process.env.NEO4J_DATABASE || "neo4j" });

// // Add fact
// export async function addFact(subject, relation, object) {
//   await session.run(
//     `MERGE (s:Entity {name: $subject})
//      MERGE (o:Entity {name: $object})
//      MERGE (s)-[:RELATION {type: $relation}]->(o)`,
//     { subject, relation, object }
//   );
// }

// // Query facts
// export async function queryFacts(subject) {
//   const result = await session.run(
//     `MATCH (s:Entity {name: $subject})-[r:RELATION]->(o)
//      RETURN o.name AS object, r.type AS relation`,
//     { subject }
//   );
//   return result.records.map(r => ({
//     object: r.get("object"),
//     relation: r.get("relation")
//   }));
// }


import neo4j from "neo4j-driver";
import dotenv from "dotenv";
dotenv.config();


const driver = neo4j.driver(
  process.env.NEO4J_URI,
  neo4j.auth.basic(
    process.env.NEO4J_USERNAME,
    process.env.NEO4J_PASSWORD
  )
);

// Add fact
export async function addFact(subject, relation, object) {
  const session = driver.session();

  try {
    const query = `
      MERGE (s:Entity {name: $subject})
      MERGE (o:Entity {name: $object})
      MERGE (s)-[r:${relation.toUpperCase()}]->(o)
    `;

    await session.run(query, { subject, object });

  } finally {
    await session.close();
  }
}

// Query facts
export async function queryFacts(text) {
  const session = driver.session();

  try {
    const keyword = text.toLowerCase().split(" ")[0];

    const result = await session.run(
      `
      MATCH (s)-[r]->(o)
      WHERE 
        toLower(s.name) CONTAINS $keyword
        OR toLower(o.name) CONTAINS $keyword
      RETURN s.name AS subject, type(r) AS relation, o.name AS object
      LIMIT 10
      `,
      { keyword }
    );

    return result.records.map(r => ({
      subject: r.get("subject"),
      relation: r.get("relation"),
      object: r.get("object")
    }));

  } finally {
    await session.close();
  }
}