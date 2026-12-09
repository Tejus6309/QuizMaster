import mysql from 'mysql2/promise'

const databaseHost = process.env.DB_HOST || '127.0.0.1'
const isLoopback = ['127.0.0.1', 'localhost', '::1'].includes(databaseHost.toLowerCase())

export const pool = mysql.createPool({
  host: databaseHost,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'quizmaster_app',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'quizmaster',
  timezone: 'Z',
  connectionLimit: 8,
  // MySQL may request full authentication on the first password login.
  allowPublicKeyRetrieval: isLoopback,
})

export async function atomic(action) {
  for (let attempt = 0; ; attempt++) {
    const db = await pool.getConnection()
    try {
      await db.beginTransaction()
      const result = await action(db)
      await db.commit()
      return result
    } catch (error) {
      await db.rollback()
      if (attempt >= 2 || error.code !== 'ER_LOCK_DEADLOCK') throw error
    } finally {
      db.release()
    }
  }
}

export async function rows(db, sql, args = []) {
  const [result] = await db.execute(sql, args)
  return result
}

export async function one(db, sql, args = []) {
  const [row] = await rows(db, sql, args)
  return row
}
