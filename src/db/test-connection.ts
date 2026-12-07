// import { db } from "./index";

// async function testConnection() {
//   try {
//     const result = await db.execute("SELECT current_database(), NOW()");

//     console.log("Database connected successfully!");
//     console.log(result.rows);
//   } catch (error) {
//     console.error("Database connection failed:", error);
//     process.exitCode = 1;
//   }
// }

// testConnection();

import "dotenv/config";

async function testConnection() {
  try {
    // Import database after loading environment variables
    const { db } = await import("./index");
    const { sql } = await import("drizzle-orm");

    const result = await db.execute(sql`SELECT current_database(), NOW()`);

    console.log("Database connected successfully!");
    console.log(result.rows);

    process.exitCode = 0;
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exitCode = 1;
  }
}

testConnection();
