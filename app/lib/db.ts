import { Pool, QueryResult } from 'pg';


const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl:
    process.env.NODE_ENV === 'production'
      ? { rejectUnauthorized: false }
      : false,
});



export async function query(
  text: string,
  params?: any[]
): Promise<QueryResult<any>> {
  const start = Date.now();


  try {
    const result = await pool.query(text, params);

    const duration = Date.now() - start;

    console.log('Executed Query', {
      text,
      duration,
      rows: result.rowCount,
    });

    return result;
  } catch (error) {
    console.error('Database Query Error:', error);
    throw error;
  }
}

export default pool;