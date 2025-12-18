// ==================== Verification Code Operations ====================
export const verificationDB = {
  // ...（PostgreSQL用の実装をここに記述）
};

// ==================== Password Reset Token Operations ====================
export const resetTokenDB = {
  // ...（PostgreSQL用の実装をここに記述）
};
// Database Service - SQLite

import pkg from 'pg';
const { Pool } = pkg;

import dotenv from 'dotenv';
dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error('DATABASE_URL is not set. Set your Neon/PostgreSQL connection string in .env');
}

const pool = new Pool({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } });

// ==================== Schema Creation ====================
async function initializeSchema() {
  // Users table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      username TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      avatar TEXT,
      bio TEXT,
      is_email_verified BOOLEAN DEFAULT FALSE,
      is_admin BOOLEAN DEFAULT FALSE,
      trust_score INTEGER DEFAULT 100,
      daily_like_limit INTEGER DEFAULT 10,
      daily_like_count INTEGER DEFAULT 0,
      last_like_date TEXT,
      failed_login_attempts INTEGER DEFAULT 0,
      locked_until TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ,
      last_login_at TIMESTAMPTZ
    );
  `);
  // ...他テーブルも同様にCREATE TABLE ...
  // 省略（必要に応じて追加）
  console.log('[database] PostgreSQL schema initialized');
}
initializeSchema();

// ==================== User Operations ====================
export const userDB = {
  // Find user by email
  async findByEmail(email) {
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
    return rows[0] ? mapUserFromDB(rows[0]) : null;
  },

  // Create new user
  async create(userData) {
    await pool.query(`
      INSERT INTO users (id, email, username, password_hash, avatar, bio, is_email_verified, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `, [
      userData.id,
      userData.email.toLowerCase(),
      userData.username,
      userData.passwordHash,
      userData.avatar || null,
      userData.bio || null,
      userData.isEmailVerified ? true : false,
      userData.createdAt || new Date().toISOString()
    ]);
    return true;
  },

  // Update user
  async update(email, updates) {
    const allowedFields = ['username', 'avatar', 'bio', 'password_hash', 'is_email_verified', 
      'trust_score', 'daily_like_count', 'last_like_date', 
      'failed_login_attempts', 'locked_until', 'last_login_at'];
    const fieldMap = {
      username: 'username',
      avatar: 'avatar',
      bio: 'bio',
      passwordHash: 'password_hash',
      isEmailVerified: 'is_email_verified',
      trustScore: 'trust_score',
      dailyLikeCount: 'daily_like_count',
      lastLikeDate: 'last_like_date',
      failedLoginAttempts: 'failed_login_attempts',
      lockedUntil: 'locked_until',
      lastLoginAt: 'last_login_at'
    };
    const setClauses = [];
    const values = [];
    let idx = 1;
    for (const [key, value] of Object.entries(updates)) {
      const dbField = fieldMap[key];
      if (dbField && allowedFields.includes(dbField)) {
        setClauses.push(`${dbField} = $${idx}`);
        values.push(value);
        idx++;
      }
    }
    if (setClauses.length === 0) return false;
    setClauses.push(`updated_at = $${idx}`);
    values.push(new Date().toISOString());
    values.push(email.toLowerCase());
    const sql = `UPDATE users SET ${setClauses.join(', ')} WHERE email = $${idx + 1}`;
    await pool.query(sql, values);
    return true;
  },

  // Check if email exists
  async emailExists(email) {
    const { rows } = await pool.query('SELECT 1 FROM users WHERE email = $1', [email.toLowerCase()]);
    return !!rows[0];
  }
};

function mapUserFromDB(row) {
  return {
    id: row.id,
    email: row.email,
    username: row.username,
    passwordHash: row.password_hash,
    avatar: row.avatar,
    bio: row.bio,
    isEmailVerified: row.is_email_verified,
    isAdmin: row.is_admin,
    trustScore: row.trust_score,
    dailyLikeLimit: row.daily_like_limit,
    dailyLikeCount: row.daily_like_count,
    lastLikeDate: row.last_like_date,
    failedLoginAttempts: row.failed_login_attempts,
    lockedUntil: row.locked_until,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastLoginAt: row.last_login_at
  };
}





// JSONからのユーザーデータ移行（PostgreSQL用）
export async function migrateFromJSON(jsonPath) {
  const fs = await import('fs');
  if (!fs.existsSync(jsonPath)) {
    console.log('[database] No JSON file to migrate');
    return 0;
  }
  try {
    const jsonData = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
    let migrated = 0;
    for (const [email, userData] of Object.entries(jsonData)) {
      // Check if user already exists
      if (await userDB.emailExists(email)) {
        console.log(`[database] User ${email} already exists, skipping`);
        continue;
      }
      await userDB.create({
        id: userData.id,
        email: email,
        username: userData.username,
        passwordHash: userData.passwordHash,
        avatar: userData.avatar || null,
        bio: userData.bio || null,
        isEmailVerified: userData.isEmailVerified || false,
        createdAt: userData.createdAt
      });
      migrated++;
    }
    console.log(`[database] Migrated ${migrated} users from JSON`);
    // Rename old file as backup
    if (migrated > 0) {
      fs.renameSync(jsonPath, jsonPath + '.backup');
      console.log(`[database] Backup created: ${jsonPath}.backup`);
    }
    return migrated;
  } catch (err) {
    console.error('[database] Migration error:', err);
    return 0;
  }
}
