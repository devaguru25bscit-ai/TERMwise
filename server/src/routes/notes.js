const express = require('express');
const { z } = require('zod');
const { getDb } = require('../db/database');
const { ok, fail, asyncHandler } = require('../utils/response');
const { makeId, safeJsonParse } = require('../utils/security');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

function formatNoteRow(row, userMeta = {}) {
  return {
    id: row.id,
    slug: row.slug,
    category_id: row.category_id,
    category_name: row.category_name,
    category_slug: row.category_slug,
    category_color: row.category_color,
    category_icon: row.category_icon,
    title: row.title,
    summary: row.summary,
    introduction: row.introduction,
    learning_objectives: safeJsonParse(row.learning_objectives_json, []),
    terminology: safeJsonParse(row.terminology_json, []),
    examples: safeJsonParse(row.examples_json, []),
    key_points: safeJsonParse(row.key_points_json, []),
    awareness_tips: safeJsonParse(row.awareness_tips_json, []),
    legal_references: safeJsonParse(row.legal_references_json, []),
    related_slugs: safeJsonParse(row.related_slugs_json, []),
    difficulty: row.difficulty,
    reading_time_minutes: row.reading_time_minutes,
    status: row.status,
    version: row.version,
    last_verified_date: row.last_verified_date,
    views_count: row.views_count,
    updated_at: row.updated_at,
    ...userMeta,
  };
}

// GET /api/notes/categories
router.get('/categories', asyncHandler(async (_req, res) => {
  const db = getDb();
  const categories = db.prepare(`
    SELECT c.*,
           (SELECT COUNT(*) FROM educational_notes n WHERE n.category_id = c.id AND n.status = 'published') AS notes_count
    FROM note_categories c
    ORDER BY c.sort_order ASC, c.name ASC
  `).all();
  return ok(res, categories);
}));

// GET /api/notes/search/suggestions?q=
router.get('/search/suggestions', asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  const db = getDb();
  if (!q) {
    const popular = db.prepare(`
      SELECT query, COUNT(*) AS count FROM search_history
      GROUP BY lower(query) ORDER BY count DESC LIMIT 6
    `).all().map((r) => r.query);
    return ok(res, {
      suggestions: [],
      popular: popular.length ? popular : ['dark patterns', 'auto-renewal', 'DPDP Act', 'privacy policy', 'refunds', 'clickwrap'],
    });
  }

  const pattern = `%${q}%`;
  const noteHits = db.prepare(`
    SELECT slug, title, 'note' AS type, c.name AS subtitle
    FROM educational_notes n
    JOIN note_categories c ON c.id = n.category_id
    WHERE n.status = 'published' AND (n.title LIKE ? OR n.summary LIKE ? OR n.terminology_json LIKE ?)
    ORDER BY n.views_count DESC
    LIMIT 6
  `).all(pattern, pattern, pattern);

  const termHits = db.prepare(`
    SELECT term AS title, category_name AS subtitle, 'term' AS type, term AS slug
    FROM flashcards
    WHERE term LIKE ? OR definition LIKE ?
    LIMIT 4
  `).all(pattern, pattern);

  return ok(res, { suggestions: [...noteHits, ...termHits], popular: [] });
}));

// GET /api/notes/search/history
router.get('/search/history', asyncHandler(async (req, res) => {
  const db = getDb();
  const popular = db.prepare(`
    SELECT query, COUNT(*) AS count FROM search_history
    GROUP BY lower(query) ORDER BY count DESC LIMIT 8
  `).all().map((r) => r.query);

  const recent = req.user
    ? db.prepare(`
        SELECT DISTINCT query FROM search_history
        WHERE user_id = ? ORDER BY created_at DESC LIMIT 6
      `).all(req.user.id).map((r) => r.query)
    : [];

  return ok(res, {
    recent,
    popular: popular.length ? popular : ['dark patterns', 'subscription renewal', 'DPDP Rules 2025', 'cookies', 'refund policy', 'arbitration'],
  });
}));

// GET /api/notes?q=&category=&difficulty=&sort=&page=&limit=
router.get('/', asyncHandler(async (req, res) => {
  const db = getDb();
  const q = String(req.query.q || '').trim();
  const category = String(req.query.category || '').trim();
  const difficulty = String(req.query.difficulty || '').trim();
  const sort = String(req.query.sort || 'recommended');
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12)));
  const offset = (page - 1) * limit;

  const where = [`n.status = 'published'`];
  const params = [];

  if (category && category !== 'all') {
    where.push('c.slug = ?');
    params.push(category);
  }
  if (difficulty && difficulty !== 'all') {
    where.push('n.difficulty = ?');
    params.push(difficulty);
  }
  if (q) {
    const like = `%${q}%`;
    where.push(`(
      n.title LIKE ? OR n.summary LIKE ? OR n.introduction LIKE ?
      OR n.terminology_json LIKE ? OR n.key_points_json LIKE ?
      OR n.legal_references_json LIKE ? OR c.name LIKE ?
    )`);
    params.push(like, like, like, like, like, like, like);
  }

  const orderBy =
    sort === 'newest' ? 'n.updated_at DESC'
      : sort === 'popular' ? 'n.views_count DESC'
        : sort === 'shortest' ? 'n.reading_time_minutes ASC'
          : sort === 'title' ? 'n.title ASC'
            : 'c.sort_order ASC, n.views_count DESC';

  const whereSql = where.join(' AND ');
  const total = db.prepare(`
    SELECT COUNT(*) AS count
    FROM educational_notes n
    JOIN note_categories c ON c.id = n.category_id
    WHERE ${whereSql}
  `).get(...params).count;

  const rows = db.prepare(`
    SELECT n.*, c.name AS category_name, c.slug AS category_slug, c.color AS category_color, c.icon AS category_icon
    FROM educational_notes n
    JOIN note_categories c ON c.id = n.category_id
    WHERE ${whereSql}
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset);

  if (q) {
    db.prepare(`INSERT INTO search_history (id, user_id, query, results_count) VALUES (?, ?, ?, ?)`)
      .run(makeId(), req.user ? req.user.id : null, q.slice(0, 120), total);
  }

  let progressMap = {};
  let bookmarkSet = new Set();
  if (req.user) {
    db.prepare('SELECT note_id, progress_percent, completed FROM user_progress WHERE user_id = ?')
      .all(req.user.id)
      .forEach((p) => { progressMap[p.note_id] = p; });
    db.prepare('SELECT note_id FROM bookmarks WHERE user_id = ?')
      .all(req.user.id)
      .forEach((b) => bookmarkSet.add(b.note_id));
  }

  const data = rows.map((row) =>
    formatNoteRow(row, {
      user_progress: progressMap[row.id] ? progressMap[row.id].progress_percent : 0,
      user_completed: progressMap[row.id] ? Boolean(progressMap[row.id].completed) : false,
      is_bookmarked: bookmarkSet.has(row.id),
    })
  );

  // Recommend fallback topics when zero search results
  const recommendations = total === 0
    ? db.prepare(`
        SELECT n.slug, n.title, c.name AS category_name, n.difficulty
        FROM educational_notes n
        JOIN note_categories c ON c.id = n.category_id
        WHERE n.status = 'published'
        ORDER BY n.views_count DESC LIMIT 3
      `).all()
    : [];

  return ok(res, data, 'Notes retrieved', 200, {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    recommendations,
  });
}));

// GET /api/notes/:slug
router.get('/:slug', asyncHandler(async (req, res) => {
  const db = getDb();
  const row = db.prepare(`
    SELECT n.*, c.name AS category_name, c.slug AS category_slug, c.color AS category_color, c.icon AS category_icon
    FROM educational_notes n
    JOIN note_categories c ON c.id = n.category_id
    WHERE n.slug = ? AND (n.status = 'published' OR ?)
  `).get(req.params.slug, req.user && req.user.role === 'admin' ? 1 : 0);

  if (!row) return fail(res, 'Educational note not found.', 404);

  db.prepare('UPDATE educational_notes SET views_count = views_count + 1 WHERE id = ?').run(row.id);

  const sections = db.prepare(`
    SELECT * FROM note_sections WHERE note_id = ? ORDER BY section_order ASC
  `).all(row.id);

  const relatedSlugs = safeJsonParse(row.related_slugs_json, []);
  let related = [];
  if (relatedSlugs.length > 0) {
    const placeholders = relatedSlugs.map(() => '?').join(',');
    related = db.prepare(`
      SELECT n.slug, n.title, n.summary, n.difficulty, n.reading_time_minutes, c.name AS category_name
      FROM educational_notes n
      JOIN note_categories c ON c.id = n.category_id
      WHERE n.slug IN (${placeholders}) AND n.status = 'published'
    `).all(...relatedSlugs);
  }

  // Prev / next ordered by category sort_order
  const allOrdered = db.prepare(`
    SELECT n.slug, n.title
    FROM educational_notes n
    JOIN note_categories c ON c.id = n.category_id
    WHERE n.status = 'published'
    ORDER BY c.sort_order ASC, n.created_at ASC
  `).all();
  const idx = allOrdered.findIndex((n) => n.slug === row.slug);
  const prevNote = idx > 0 ? allOrdered[idx - 1] : null;
  const nextNote = idx >= 0 && idx < allOrdered.length - 1 ? allOrdered[idx + 1] : null;

  let userMeta = { user_progress: 0, user_completed: false, is_bookmarked: false, bookmark: null };
  if (req.user) {
    const prog = db.prepare('SELECT progress_percent, completed, time_spent_seconds FROM user_progress WHERE user_id = ? AND note_id = ?')
      .get(req.user.id, row.id);
    const bm = db.prepare('SELECT id, collection_id, personal_note FROM bookmarks WHERE user_id = ? AND note_id = ?')
      .get(req.user.id, row.id);
    userMeta = {
      user_progress: prog ? prog.progress_percent : 0,
      user_completed: prog ? Boolean(prog.completed) : false,
      is_bookmarked: Boolean(bm),
      bookmark: bm || null,
    };

    // Track note opened passively if not already tracked today
    if (!prog) {
      db.prepare(`
        INSERT OR IGNORE INTO user_progress (user_id, note_id, progress_percent, completed, last_opened_at)
        VALUES (?, ?, 10, 0, datetime('now'))
      `).run(req.user.id, row.id);
      db.prepare(`
        INSERT INTO learning_history (id, user_id, activity_type, entity_type, entity_id, title, duration_seconds)
        VALUES (?, ?, 'note_opened', 'note', ?, ?, 60)
      `).run(makeId(), req.user.id, row.id, `Started reading: ${row.title}`);
    }
  }

  return ok(res, {
    ...formatNoteRow(row, userMeta),
    sections,
    related,
    prevNote,
    nextNote,
  });
}));

// POST /api/notes/:id/progress
router.post('/:id/progress', requireAuth, validate(z.object({
  progressPercent: z.number().min(0).max(100),
  completed: z.boolean().optional(),
  timeSpentSeconds: z.number().min(0).max(7200).optional().default(0),
})), asyncHandler(async (req, res) => {
  const db = getDb();
  const note = db.prepare('SELECT id, title FROM educational_notes WHERE id = ?').get(req.params.id);
  if (!note) return fail(res, 'Note not found.', 404);

  const existing = db.prepare('SELECT progress_percent, completed, time_spent_seconds FROM user_progress WHERE user_id = ? AND note_id = ?')
    .get(req.user.id, note.id);

  const newPct = Math.max(existing ? existing.progress_percent : 0, Math.round(req.body.progressPercent));
  const completed = req.body.completed !== undefined ? (req.body.completed ? 1 : 0) : (newPct >= 95 ? 1 : (existing ? existing.completed : 0));
  const totalSec = (existing ? existing.time_spent_seconds : 0) + Math.round(req.body.timeSpentSeconds || 0);

  db.prepare(`
    INSERT INTO user_progress (user_id, note_id, progress_percent, completed, time_spent_seconds, last_opened_at, completed_at)
    VALUES (?, ?, ?, ?, ?, datetime('now'), ?)
    ON CONFLICT(user_id, note_id) DO UPDATE SET
      progress_percent = excluded.progress_percent,
      completed = excluded.completed,
      time_spent_seconds = excluded.time_spent_seconds,
      last_opened_at = datetime('now'),
      completed_at = COALESCE(user_progress.completed_at, excluded.completed_at)
  `).run(req.user.id, note.id, completed ? 100 : newPct, completed, totalSec, completed ? new Date().toISOString() : null);

  if (req.body.timeSpentSeconds > 0) {
    const addMins = Math.max(1, Math.round(req.body.timeSpentSeconds / 60));
    db.prepare(`UPDATE user_profiles SET total_study_minutes = total_study_minutes + ? WHERE user_id = ?`).run(addMins, req.user.id);
  }

  if (completed && (!existing || !existing.completed)) {
    db.prepare(`
      INSERT INTO learning_history (id, user_id, activity_type, entity_type, entity_id, title, duration_seconds)
      VALUES (?, ?, 'note_completed', 'note', ?, ?, ?)
    `).run(makeId(), req.user.id, note.id, `Completed: ${note.title}`, Math.max(60, req.body.timeSpentSeconds || 0));
  }

  return ok(res, { note_id: note.id, progress_percent: completed ? 100 : newPct, completed: Boolean(completed) }, 'Progress saved.');
}));

module.exports = router;
