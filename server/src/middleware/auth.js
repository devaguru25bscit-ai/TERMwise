const { getDb } = require('../db/database');
const { sha256 } = require('../utils/security');
const { fail } = require('../utils/response');

const SESSION_COOKIE = 'termwise_session';

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies[SESSION_COOKIE]) {
    return req.cookies[SESSION_COOKIE];
  }
  return null;
}

function attachUser(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      req.user = null;
      return next();
    }
    const db = getDb();
    const tokenHash = sha256(token);
    const session = db.prepare(`
      SELECT s.id AS session_id, s.expires_at,
             u.id, u.email, u.role, u.email_verified, u.is_active,
             p.full_name, p.bio, p.institution, p.learning_goal,
             p.preferred_level, p.avatar_initials, p.streak_days, p.total_study_minutes
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      LEFT JOIN user_profiles p ON p.user_id = u.id
      WHERE s.token_hash = ?
    `).get(tokenHash);

    if (!session || !session.is_active) {
      req.user = null;
      return next();
    }
    if (new Date(session.expires_at).getTime() < Date.now()) {
      db.prepare('DELETE FROM sessions WHERE id = ?').run(session.session_id);
      req.user = null;
      return next();
    }

    req.user = {
      id: session.id,
      email: session.email,
      role: session.role,
      email_verified: Boolean(session.email_verified),
      full_name: session.full_name || 'Student',
      bio: session.bio || '',
      institution: session.institution || '',
      learning_goal: session.learning_goal || '',
      preferred_level: session.preferred_level || 'beginner',
      avatar_initials: session.avatar_initials || 'TW',
      streak_days: session.streak_days || 0,
      total_study_minutes: session.total_study_minutes || 0,
      session_id: session.session_id,
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return fail(res, 'Authentication required. Please log in to continue.', 401);
  }
  return next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return fail(res, 'Authentication required.', 401);
    }
    if (!roles.includes(req.user.role)) {
      return fail(res, 'Forbidden: you do not have permission to perform this action.', 403);
    }
    return next();
  };
}

module.exports = { SESSION_COOKIE, attachUser, requireAuth, requireRole, extractToken };
