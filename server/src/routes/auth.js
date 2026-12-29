const express = require('express');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const { getDb } = require('../db/database');
const config = require('../config');
const { ok, created, fail, asyncHandler } = require('../utils/response');
const {
  hashPassword,
  verifyPassword,
  generateSecureToken,
  sha256,
  makeId,
  getInitials,
  sanitizeText,
} = require('../utils/security');
const { validate } = require('../middleware/validate');
const { SESSION_COOKIE, requireAuth, extractToken } = require('../middleware/auth');
const { logAudit } = require('../utils/audit');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' },
});

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please provide a valid email address').max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  institution: z.string().trim().max(120).optional().default(''),
  preferredLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional().default('beginner'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email required'),
  password: z.string().min(1, 'Password is required'),
});

const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2).max(80),
  bio: z.string().trim().max(400).optional().default(''),
  institution: z.string().trim().max(120).optional().default(''),
  learning_goal: z.string().trim().max(240).optional().default(''),
  preferred_level: z.enum(['beginner', 'intermediate', 'advanced']).optional().default('beginner'),
});

function createSession(db, userId, req, res) {
  const rawToken = generateSecureToken(32);
  const tokenHash = sha256(rawToken);
  const expiresAt = new Date(Date.now() + config.tokenExpiryHours * 60 * 60 * 1000).toISOString();
  db.prepare(`
    INSERT INTO sessions (id, user_id, token_hash, user_agent, ip_address, expires_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(makeId(), userId, tokenHash, (req.headers['user-agent'] || '').slice(0, 200), req.ip || '', expiresAt);

  res.cookie(SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProd,
    maxAge: config.tokenExpiryHours * 60 * 60 * 1000,
    path: '/',
  });
  return rawToken;
}

function getSafeUser(db, userId) {
  const row = db.prepare(`
    SELECT u.id, u.email, u.role, u.email_verified, u.is_active, u.last_login_at, u.created_at,
           p.full_name, p.bio, p.institution, p.learning_goal, p.preferred_level,
           p.avatar_initials, p.streak_days, p.total_study_minutes
    FROM users u
    LEFT JOIN user_profiles p ON p.user_id = u.id
    WHERE u.id = ?
  `).get(userId);
  if (!row) return null;
  return { ...row, email_verified: Boolean(row.email_verified), is_active: Boolean(row.is_active) };
}

router.post('/register', authLimiter, validate(registerSchema), asyncHandler(async (req, res) => {
  const db = getDb();
  const email = req.body.email.toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return fail(res, 'An account with this email already exists.', 409);
  }

  const userId = makeId();
  const verifyToken = generateSecureToken(20);
  const fullName = sanitizeText(req.body.fullName);

  db.prepare(`
    INSERT INTO users (id, email, password_hash, role, email_verified, email_verification_token, is_active, last_login_at)
    VALUES (?, ?, ?, 'student', 0, ?, 1, datetime('now'))
  `).run(userId, email, hashPassword(req.body.password), sha256(verifyToken));

  db.prepare(`
    INSERT INTO user_profiles (user_id, full_name, institution, preferred_level, avatar_initials, streak_days)
    VALUES (?, ?, ?, ?, ?, 1)
  `).run(userId, fullName, sanitizeText(req.body.institution), req.body.preferredLevel, getInitials(fullName));

  const sessionToken = createSession(db, userId, req, res);
  logAudit({ userId, action: 'user.register', entityType: 'user', entityId: userId, ipAddress: req.ip });

  return created(res, {
    user: getSafeUser(db, userId),
    token: sessionToken,
    // Returned in dev/academic mode so verification flow can be tested without live SMTP
    verificationPreviewToken: config.isProd ? undefined : verifyToken,
  }, 'Account created successfully! Welcome to Termwise.');
}));

router.post('/login', authLimiter, validate(loginSchema), asyncHandler(async (req, res) => {
  const db = getDb();
  const email = req.body.email.toLowerCase();
  const user = db.prepare('SELECT id, email, password_hash, role, is_active FROM users WHERE email = ?').get(email);
  if (!user || !verifyPassword(req.body.password, user.password_hash)) {
    logAudit({ action: 'user.login_failed', entityType: 'user', ipAddress: req.ip, details: { email } });
    return fail(res, 'Invalid email or password.', 401);
  }
  if (!user.is_active) {
    return fail(res, 'This account has been deactivated. Please contact an administrator.', 403);
  }

  db.prepare(`UPDATE users SET last_login_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`).run(user.id);
  const sessionToken = createSession(db, user.id, req, res);
  logAudit({ userId: user.id, action: 'user.login', entityType: 'user', entityId: user.id, ipAddress: req.ip });

  return ok(res, { user: getSafeUser(db, user.id), token: sessionToken }, 'Signed in successfully.');
}));

router.post('/logout', asyncHandler(async (req, res) => {
  const token = extractToken(req);
  if (token) {
    const db = getDb();
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
  }
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  if (req.user) {
    logAudit({ userId: req.user.id, action: 'user.logout', entityType: 'user', entityId: req.user.id, ipAddress: req.ip });
  }
  return ok(res, null, 'Signed out successfully.');
}));

router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const db = getDb();
  return ok(res, { user: getSafeUser(db, req.user.id) });
}));

router.put('/profile', requireAuth, validate(profileUpdateSchema), asyncHandler(async (req, res) => {
  const db = getDb();
  const fullName = sanitizeText(req.body.full_name);
  db.prepare(`
    UPDATE user_profiles
    SET full_name = ?, bio = ?, institution = ?, learning_goal = ?,
        preferred_level = ?, avatar_initials = ?, updated_at = datetime('now')
    WHERE user_id = ?
  `).run(
    fullName,
    sanitizeText(req.body.bio),
    sanitizeText(req.body.institution),
    sanitizeText(req.body.learning_goal),
    req.body.preferred_level,
    getInitials(fullName),
    req.user.id
  );
  logAudit({ userId: req.user.id, action: 'user.profile_updated', entityType: 'user', entityId: req.user.id, ipAddress: req.ip });
  return ok(res, { user: getSafeUser(db, req.user.id) }, 'Profile updated successfully.');
}));

router.post('/verify-email', authLimiter, validate(z.object({ token: z.string().min(8) })), asyncHandler(async (req, res) => {
  const db = getDb();
  const hash = sha256(req.body.token);
  const user = db.prepare('SELECT id FROM users WHERE email_verification_token = ?').get(hash);
  if (!user) return fail(res, 'Invalid or expired verification token.', 400);
  db.prepare(`UPDATE users SET email_verified = 1, email_verification_token = NULL, updated_at = datetime('now') WHERE id = ?`).run(user.id);
  return ok(res, null, 'Email verified successfully.');
}));

router.post('/forgot-password', authLimiter, validate(z.object({ email: z.string().trim().email() })), asyncHandler(async (req, res) => {
  const db = getDb();
  const email = req.body.email.toLowerCase();
  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  let previewToken;
  if (user) {
    const rawReset = generateSecureToken(20);
    const expires = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    db.prepare(`UPDATE users SET password_reset_token = ?, password_reset_expires = ?, updated_at = datetime('now') WHERE id = ?`)
      .run(sha256(rawReset), expires, user.id);
    if (!config.isProd) previewToken = rawReset;
  }
  return ok(
    res,
    previewToken ? { resetPreviewToken: previewToken } : null,
    'If an account exists for that email, password reset instructions have been prepared.'
  );
}));

router.post('/reset-password', authLimiter, validate(z.object({
  token: z.string().min(8),
  newPassword: z.string().min(8).max(128).regex(/[A-Za-z]/).regex(/[0-9]/),
})), asyncHandler(async (req, res) => {
  const db = getDb();
  const hash = sha256(req.body.token);
  const user = db.prepare('SELECT id, password_reset_expires FROM users WHERE password_reset_token = ?').get(hash);
  if (!user || !user.password_reset_expires || new Date(user.password_reset_expires).getTime() < Date.now()) {
    return fail(res, 'Invalid or expired password reset token.', 400);
  }
  db.prepare(`
    UPDATE users
    SET password_hash = ?, password_reset_token = NULL, password_reset_expires = NULL, updated_at = datetime('now')
    WHERE id = ?
  `).run(hashPassword(req.body.newPassword), user.id);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
  logAudit({ userId: user.id, action: 'user.password_reset', entityType: 'user', entityId: user.id, ipAddress: req.ip });
  return ok(res, null, 'Password updated successfully. Please log in with your new password.');
}));

router.post('/change-password', requireAuth, validate(z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128).regex(/[A-Za-z]/).regex(/[0-9]/),
})), asyncHandler(async (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!row || !verifyPassword(req.body.currentPassword, row.password_hash)) {
    return fail(res, 'Current password is incorrect.', 400);
  }
  db.prepare(`UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`)
    .run(hashPassword(req.body.newPassword), req.user.id);
  logAudit({ userId: req.user.id, action: 'user.password_changed', entityType: 'user', entityId: req.user.id, ipAddress: req.ip });
  return ok(res, null, 'Password changed successfully.');
}));

router.delete('/account', requireAuth, validate(z.object({ password: z.string().min(1) })), asyncHandler(async (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT password_hash, role FROM users WHERE id = ?').get(req.user.id);
  if (!row || !verifyPassword(req.body.password, row.password_hash)) {
    return fail(res, 'Password verification failed.', 400);
  }
  if (row.role === 'admin') {
    const adminCount = db.prepare(`SELECT COUNT(*) as c FROM users WHERE role = 'admin'`).get().c;
    if (adminCount <= 1) return fail(res, 'Cannot delete the only administrator account.', 400);
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(req.user.id);
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  return ok(res, null, 'Account deleted permanently.');
}));

module.exports = router;
