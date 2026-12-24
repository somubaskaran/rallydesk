import mysql from 'mysql2/promise';

let pool;

export function getDatabasePool() {
  if (pool) return pool;

  const missing = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME']
    .filter((name) => !process.env[name]);
  if (missing.length) {
    const error = new Error(`Missing database configuration: ${missing.join(', ')}`);
    error.code = 'DB_CONFIG_MISSING';
    throw error;
  }

  const port = Number(process.env.DB_PORT || 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    const error = new Error('DB_PORT is not a valid TCP port');
    error.code = 'DB_CONFIG_INVALID';
    throw error;
  }

  pool = mysql.createPool({
    host: process.env.DB_HOST,
    port,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 2,
    queueLimit: 10,
    connectTimeout: 5000,
  });

  return pool;
}

export async function checkDatabaseConnection() {
  const port = Number(process.env.DB_PORT || 3306);
  try {
    await getDatabasePool().query('SELECT 1');
    return { reachable: true, port };
  } catch (error) {
    return { reachable: false, reason: error.code || 'Database query failed', port };
  }
}

export async function listPlayers() {
  const [players] = await getDatabasePool().query(`
    SELECT id, name, club, email, phone, category, ageGroup, skillLevel, playingHand, membership, coach, membershipExpiresAt, createdAt, updatedAt
FROM ralleydesk.players
    ORDER BY name
    LIMIT 100
  `);
  return players;
}
