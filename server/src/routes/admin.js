const express = require('express');
const { z } = require('zod');
const { getDb } = require('../db/database');
const { ok, created, fail, asyncHandler } = require('../utils/response');
const { makeId, slugify, sanitizeText, safeJsonParse } = require('../utils/security');
const { requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { logAudit } = require('../utils/audit');

const router = express.Router();

// Strictly enforce admin authorization server-side for ALL routes here
router.use(requireRole('admin'));

// GET /api/admin/overview
router.get('/overview', asyncHandler(async (_req, res) => {
  const db = getDb();
  const stats = {
    totalUsers: db.prepare('SELECT COUNT(*) AS c FROM users').get().c,
    activeLearners: db.prepare(`SELECT COUNT(DISTINCT user_id) AS c FROM learning_history WHERE created_at >= datetime('now', '-30 days')`).get().c,
    totalNotes: db.prepare('SELECT COUNT(*) AS c FROM educational_notes').get().c,
    publishedNotes: db.prepare(`SELECT COUNT(*) AS c FROM educational_notes WHERE status = 'published'`).get().c,
    draftNotes: db.prepare(`SELECT COUNT(*) AS c FROM educational_notes WHERE status = 'draft'`).get().c,
    totalQuizzes: db.prepare('SELECT COUNT(*) AS c FROM quizzes').get().c,
    totalQuestions: db.prepare('SELECT COUNT(*) AS c FROM quiz_questions').get().c,
    quizAttempts: db.prepare('SELECT COUNT(*) AS c FROM quiz_attempts').get().c,
    avgQuizScore: db.prepare('SELECT ROUND(AVG(percentage)) AS a FROM quiz_attempts').get().a || 0,
    openFeedback: db.prepare(`SELECT COUNT(*) AS c FROM feedback WHERE status = 'open'`).get().c,
  };

  const popularTopics = db.prepare(`
    SELECT n.title, n.views_count, c.name AS category_name, n.status
    FROM educational_notes n
    JOIN note_categories c ON c.id = n.category_id
    ORDER BY n.views_count DESC
    LIMIT 6
  `).all();

  const recentUsers = db.prepare(`
    SELECT u.id, u.email, u.role, u.is_active, u.created_at, p.full_name, p.institution
    FROM users u
    LEFT JOIN user_profiles p ON p.user_id = u.id
    ORDER BY u.created_at DESC
    LIMIT 8
  `).all().map((u) => ({ ...u, is_active: Boolean(u.is_active) }));

  const recentFeedback = db.prepare(`
    SELECT * FROM feedback ORDER BY created_at DESC LIMIT 8
  `).all();

  const categoryBreakdown = db.prepare(`
    SELECT c.name, COUNT(n.id) AS notes, COALESCE(SUM(n.views_count), 0) AS views
    FROM note_categories c
    LEFT JOIN educational_notes n ON n.category_id = c.id
    GROUP BY c.id
    ORDER BY views DESC
    LIMIT 8
  `).all();

  return ok(res, { stats, popularTopics, recentUsers, recentFeedback, categoryBreakdown });
}));

// Users management
router.get('/users', asyncHandler(async (req, res) => {
  const db = getDb();
  const q = String(req.query.q || '').trim();
  const like = `%${q}%`;
  const users = q
    ? db.prepare(`
        SELECT u.id, u.email, u.role, u.email_verified, u.is_active, u.last_login_at, u.created_at,
               p.full_name, p.institution, p.total_study_minutes
        FROM users u LEFT JOIN user_profiles p ON p.user_id = u.id
        WHERE u.email LIKE ? OR p.full_name LIKE ?
        ORDER BY u.created_at DESC
      `).all(like, like)
    : db.prepare(`
        SELECT u.id, u.email, u.role, u.email_verified, u.is_active, u.last_login_at, u.created_at,
               p.full_name, p.institution, p.total_study_minutes
        FROM users u LEFT JOIN user_profiles p ON p.user_id = u.id
        ORDER BY u.created_at DESC
      `).all();

  return ok(res, users.map((u) => ({ ...u, is_active: Boolean(u.is_active), email_verified: Boolean(u.email_verified) })));
}));

router.patch('/users/:id/status', validate(z.object({ is_active: z.boolean() })), asyncHandler(async (req, res) => {
  const db = getDb();
  if (req.params.id === req.user.id && !req.body.is_active) {
    return fail(res, 'You cannot deactivate your own admin account.', 400);
  }
  const info = db.prepare(`UPDATE users SET is_active = ?, updated_at = datetime('now') WHERE id = ?`)
    .run(req.body.is_active ? 1 : 0, req.params.id);
  if (info.changes === 0) return fail(res, 'User not found.', 404);
  logAudit({ userId: req.user.id, action: 'admin.user_status_changed', entityType: 'user', entityId: req.params.id, ipAddress: req.ip, details: req.body });
  return ok(res, null, 'User status updated.');
}));

// Feedback triage
router.get('/feedback', asyncHandler(async (_req, res) => {
  const db = getDb();
  return ok(res, db.prepare('SELECT * FROM feedback ORDER BY created_at DESC').all());
}));

router.patch('/feedback/:id', validate(z.object({ status: z.enum(['open', 'reviewed', 'resolved']) })), asyncHandler(async (req, res) => {
  const db = getDb();
  const info = db.prepare('UPDATE feedback SET status = ? WHERE id = ?').run(req.body.status, req.params.id);
  if (info.changes === 0) return fail(res, 'Feedback not found.', 404);
  return ok(res, null, 'Feedback status updated.');
}));

// CMS: Educational Notes CRUD + Versioning
router.get('/notes', asyncHandler(async (_req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT n.id, n.slug, n.title, n.summary, n.category_id, n.difficulty,
           n.reading_time_minutes, n.status, n.version, n.last_verified_date,
           n.scheduled_publish_at, n.views_count, n.updated_at,
           c.name AS category_name
    FROM educational_notes n
    JOIN note_categories c ON c.id = n.category_id
    ORDER BY n.updated_at DESC
  `).all();
  return ok(res, rows);
}));

const noteSchema = z.object({
  title: z.string().trim().min(5).max(160),
  category_id: z.string().min(1),
  summary: z.string().trim().min(10).max(400),
  introduction: z.string().trim().min(10).max(4000),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  reading_time_minutes: z.number().int().min(1).max(60).default(7),
  status: z.enum(['draft', 'scheduled', 'published', 'archived']).default('draft'),
  scheduled_publish_at: z.string().nullable().optional(),
  last_verified_date: z.string().optional(),
  key_points: z.array(z.string()).optional().default([]),
  awareness_tips: z.array(z.string()).optional().default([]),
  legal_references: z.array(z.string()).optional().default([]),
  sections: z.array(z.object({
    heading: z.string().min(2),
    content: z.string().min(5),
    callout_type: z.enum(['info', 'tip', 'warning', 'example', 'law']).nullable().optional(),
    callout_text: z.string().nullable().optional(),
  })).optional().default([]),
  change_note: z.string().optional().default('Updated via CMS'),
});

router.post('/notes', validate(noteSchema), asyncHandler(async (req, res) => {
  const db = getDb();
  const id = makeId();
  const baseSlug = slugify(req.body.title) || `note-${Date.now()}`;
  const existingSlug = db.prepare('SELECT id FROM educational_notes WHERE slug = ?').get(baseSlug);
  const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

  db.prepare(`
    INSERT INTO educational_notes (
      id, category_id, slug, title, summary, introduction,
      key_points_json, awareness_tips_json, legal_references_json,
      difficulty, reading_time_minutes, status, scheduled_publish_at,
      version, last_verified_date, author_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `).run(
    id,
    req.body.category_id,
    slug,
    sanitizeText(req.body.title),
    sanitizeText(req.body.summary),
    sanitizeText(req.body.introduction),
    JSON.stringify(req.body.key_points),
    JSON.stringify(req.body.awareness_tips),
    JSON.stringify(req.body.legal_references),
    req.body.difficulty,
    req.body.reading_time_minutes,
    req.body.status,
    req.body.scheduled_publish_at || null,
    req.body.last_verified_date || new Date().toISOString().slice(0, 10),
    req.user.id
  );

  const insertSec = db.prepare(`
    INSERT INTO note_sections (id, note_id, section_order, heading, content, callout_type, callout_text)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  req.body.sections.forEach((s, i) => {
    insertSec.run(makeId(), id, i + 1, sanitizeText(s.heading), sanitizeText(s.content), s.callout_type || null, s.callout_text ? sanitizeText(s.callout_text) : null);
  });

  db.prepare(`
    INSERT INTO note_versions (id, note_id, version, title, summary, change_note, edited_by)
    VALUES (?, ?, 1, ?, ?, ?, ?)
  `).run(makeId(), id, sanitizeText(req.body.title), sanitizeText(req.body.summary), sanitizeText(req.body.change_note), req.user.id);

  logAudit({ userId: req.user.id, action: 'cms.note_created', entityType: 'note', entityId: id, ipAddress: req.ip });
  return created(res, { id, slug }, 'Educational note created.');
}));

router.put('/notes/:id', validate(noteSchema.partial()), asyncHandler(async (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM educational_notes WHERE id = ?').get(req.params.id);
  if (!existing) return fail(res, 'Note not found.', 404);

  const newVersion = (existing.version || 1) + 1;
  const title = req.body.title ? sanitizeText(req.body.title) : existing.title;
  const summary = req.body.summary ? sanitizeText(req.body.summary) : existing.summary;
  const intro = req.body.introduction ? sanitizeText(req.body.introduction) : existing.introduction;

  db.prepare(`
    UPDATE educational_notes
    SET title = ?, category_id = ?, summary = ?, introduction = ?,
        difficulty = ?, reading_time_minutes = ?, status = ?,
        scheduled_publish_at = ?, last_verified_date = ?, version = ?,
        key_points_json = ?, awareness_tips_json = ?, legal_references_json = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    title,
    req.body.category_id || existing.category_id,
    summary,
    intro,
    req.body.difficulty || existing.difficulty,
    req.body.reading_time_minutes || existing.reading_time_minutes,
    req.body.status || existing.status,
    req.body.scheduled_publish_at !== undefined ? req.body.scheduled_publish_at : existing.scheduled_publish_at,
    req.body.last_verified_date || existing.last_verified_date,
    newVersion,
    req.body.key_points ? JSON.stringify(req.body.key_points) : existing.key_points_json,
    req.body.awareness_tips ? JSON.stringify(req.body.awareness_tips) : existing.awareness_tips_json,
    req.body.legal_references ? JSON.stringify(req.body.legal_references) : existing.legal_references_json,
    existing.id
  );

  if (Array.isArray(req.body.sections) && req.body.sections.length > 0) {
    db.prepare('DELETE FROM note_sections WHERE note_id = ?').run(existing.id);
    const insertSec = db.prepare(`
      INSERT INTO note_sections (id, note_id, section_order, heading, content, callout_type, callout_text)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    req.body.sections.forEach((s, i) => {
      insertSec.run(makeId(), existing.id, i + 1, sanitizeText(s.heading), sanitizeText(s.content), s.callout_type || null, s.callout_text ? sanitizeText(s.callout_text) : null);
    });
  }

  db.prepare(`
    INSERT INTO note_versions (id, note_id, version, title, summary, change_note, edited_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(makeId(), existing.id, newVersion, title, summary, sanitizeText(req.body.change_note || 'Content updated'), req.user.id);

  logAudit({ userId: req.user.id, action: 'cms.note_updated', entityType: 'note', entityId: existing.id, ipAddress: req.ip, details: { version: newVersion } });
  return ok(res, { id: existing.id, version: newVersion }, 'Note updated.');
}));

router.delete('/notes/:id', asyncHandler(async (req, res) => {
  const db = getDb();
  const info = db.prepare('DELETE FROM educational_notes WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return fail(res, 'Note not found.', 404);
  logAudit({ userId: req.user.id, action: 'cms.note_deleted', entityType: 'note', entityId: req.params.id, ipAddress: req.ip });
  return ok(res, null, 'Note deleted permanently.');
}));

router.get('/notes/:id/versions', asyncHandler(async (req, res) => {
  const db = getDb();
  const versions = db.prepare(`
    SELECT v.*, p.full_name AS editor_name
    FROM note_versions v LEFT JOIN user_profiles p ON p.user_id = v.edited_by
    WHERE v.note_id = ? ORDER BY v.version DESC
  `).all(req.params.id);
  return ok(res, versions);
}));

// CMS: Add Quiz Question
router.post('/quizzes', validate(z.object({
  title: z.string().trim().min(4).max(120),
  description: z.string().trim().min(8).max(400),
  category_id: z.string().nullable().optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  time_limit_minutes: z.number().int().min(2).max(60).default(10),
  passing_score: z.number().int().min(40).max(100).default(70),
})), asyncHandler(async (req, res) => {
  const db = getDb();
  const id = makeId();
  const slug = `${slugify(req.body.title)}-${Date.now().toString().slice(-4)}`;
  db.prepare(`
    INSERT INTO quizzes (id, slug, category_id, title, description, difficulty, time_limit_minutes, passing_score, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published')
  `).run(id, slug, req.body.category_id || null, sanitizeText(req.body.title), sanitizeText(req.body.description), req.body.difficulty, req.body.time_limit_minutes, req.body.passing_score);
  return created(res, { id, slug }, 'Quiz created.');
}));

router.post('/quizzes/:quizId/questions', validate(z.object({
  question_type: z.enum(['mcq', 'true_false', 'scenario']).default('mcq'),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  scenario_text: z.string().nullable().optional(),
  question_text: z.string().trim().min(5),
  options: z.array(z.string().min(1)).min(2).max(5),
  correct_option_index: z.number().int().min(0),
  explanation: z.string().trim().min(5),
  topic_tag: z.string().optional().default(''),
})), asyncHandler(async (req, res) => {
  const db = getDb();
  const quiz = db.prepare('SELECT id FROM quizzes WHERE id = ?').get(req.params.quizId);
  if (!quiz) return fail(res, 'Quiz not found.', 404);
  if (req.body.correct_option_index >= req.body.options.length) {
    return fail(res, 'Correct option index is out of bounds.', 400);
  }
  const id = makeId();
  const nextOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) + 1 AS o FROM quiz_questions WHERE quiz_id = ?').get(quiz.id).o;
  db.prepare(`
    INSERT INTO quiz_questions (id, quiz_id, question_type, difficulty, scenario_text, question_text, options_json, correct_option_index, explanation, topic_tag, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, quiz.id, req.body.question_type, req.body.difficulty, req.body.scenario_text || null, sanitizeText(req.body.question_text), JSON.stringify(req.body.options), req.body.correct_option_index, sanitizeText(req.body.explanation), sanitizeText(req.body.topic_tag), nextOrder);
  return created(res, { id }, 'Question added to quiz.');
}));

// CMS: Audit Logs
router.get('/audit-logs', asyncHandler(async (_req, res) => {
  const db = getDb();
  const logs = db.prepare(`
    SELECT a.*, u.email AS user_email
    FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id
    ORDER BY a.created_at DESC LIMIT 80
  `).all().map((l) => ({ ...l, details: safeJsonParse(l.details_json, {}) }));
  return ok(res, logs);
}));

module.exports = router;
