import { Pool } from "pg";

const pool = new Pool({
  user: process.env.PG_USER,
  host: process.env.PG_HOST,
  database: process.env.PG_DATABASE,
  password: process.env.PG_PASSWORD,
  port: Number(process.env.PG_PORT),
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

// Test connection safely (optional but clean)
pool.query("SELECT 1")
  .then(() => console.log("✅ DB CONNECTED"))
  .catch((err) => console.error("❌ DB FAILED:", err.message));

export default pool;