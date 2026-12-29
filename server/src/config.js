const path = require('node:path');
const crypto = require('node:crypto');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const isProd = process.env.NODE_ENV === 'production';

const defaultSecret = crypto.createHash('sha256').update('termwise-local-dev-secret-change-in-production').digest('hex');

const config = {
  env: process.env.NODE_ENV || 'development',
  isProd,
  port: Number(process.env.PORT || 5000),
  sessionSecret: process.env.SESSION_SECRET || defaultSecret,
  tokenExpiryHours: Number(process.env.TOKEN_EXPIRY_HOURS || 72),
  sqliteDbPath: process.env.SQLITE_DB_PATH
    ? path.resolve(__dirname, '..', process.env.SQLITE_DB_PATH)
    : path.resolve(__dirname, '../data/termwise.sqlite'),
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:5000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
};

if (isProd && !process.env.SESSION_SECRET) {
  console.warn('[SECURITY WARNING] SESSION_SECRET is not set in production environment.');
}

module.exports = config;
