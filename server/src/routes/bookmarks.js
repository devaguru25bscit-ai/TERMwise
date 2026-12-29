const express = require('express');
const { z } = require('zod');
const { getDb } = require('../db/database');
const { ok, created, fail, asyncHandler } = require('../utils/response');
const { makeId, sanitizeText } = require('../utils/security');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

// Every bookmark/collection route requires authentication and strictly scopes to req.user.id
router.use(requireAuth);

// Collections
router.get('/collections', asyncHandler(async (req, res) => {
  const db = getDb();
  const cols = db.prepare(`
    SELECT c.*,
           (SELECT COUNT(*) FROM bookmarks b WHERE b.collection_id = c.id AND b.user_id = c.user_id) AS items_count
    FROM collections c
    WHERE c.user_id = ?
    ORDER BY c.created_at DESC
  `).all(req.user.id);
  return ok(res, cols);
}));

router.post('/collections', validate(z.object({
  name: z.string().trim().min(1, 'Collection name required').max(60),
  description: z.string().trim().max(200).optional().default(''),
  color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional().default('#1d4ed8'),
})), asyncHandler(async (req, res) => {
  const db = getDb();
  const id = makeId();
  db.prepare(`INSERT INTO collections (id, user_id, name, description, color) VALUES (?, ?, ?, ?, ?)`)
    .run(id, req.user.id, sanitizeText(req.body.name), sanitizeText(req.body.description), req.body.color);
  const row = db.prepare('SELECT * FROM collections WHERE id = ? AND user_id = ?').get(id, req.user.id);
  return created(res, { ...row, items_count: 0 }, 'Collection created.');
}));

router.delete('/collections/:id', asyncHandler(async (req, res) => {
  const db = getDb();
  const info = db.prepare('DELETE FROM collections WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  if (info.changes === 0) return fail(res, 'Collection not found.', 404);
  return ok(res, null, 'Collection deleted.');
}));

// Bookmarks
router.get('/', asyncHandler(async (req, res) => {
  const db = getDb();
  const q = String(req.query.q || '').trim();
  const collectionId = String(req.query.collectionId || '').trim();
  const where = ['b.user_id = ?'];
  const params = [req.user.id];

  if (collectionId && collectionId !== 'all') {
    where.push('b.collection_id = ?');
    params.push(collectionId);
  }
  if (q) {
    const like = `%${q}%`;
    where.push('(n.title LIKE ? OR n.summary LIKE ? OR b.personal_note LIKE ? OR cat.name LIKE ?)');
    params.push(like, like, like, like);
  }

  const rows = db.prepare(`
    SELECT b.id, b.note_id, b.collection_id, b.personal_note, b.created_at, b.updated_at,
           n.slug AS note_slug, n.title AS note_title, n.summary AS note_summary,
           n.difficulty, n.reading_time_minutes,
           cat.name AS category_name, cat.color AS category_color,
           col.name AS collection_name, col.color AS collection_color,
           COALESCE(up.progress_percent, 0) AS progress_percent,
           COALESCE(up.completed, 0) AS completed
    FROM bookmarks b
    JOIN educational_notes n ON n.id = b.note_id
    JOIN note_categories cat ON cat.id = n.category_id
    LEFT JOIN collections col ON col.id = b.collection_id
    LEFT JOIN user_progress up ON up.user_id = b.user_id AND up.note_id = b.note_id
    WHERE ${where.join(' AND ')}
    ORDER BY b.updated_at DESC
  `).all(...params).map((r) => ({ ...r, completed: Boolean(r.completed) }));

  return ok(res, rows);
}));

router.post('/', validate(z.object({
  noteId: z.string().min(1),
  collectionId: z.string().nullable().optional(),
  personalNote: z.string().trim().max(1500).optional().default(''),
})), asyncHandler(async (req, res) => {
  const db = getDb();
  const note = db.prepare('SELECT id, title FROM educational_notes WHERE id = ?').get(req.body.noteId);
  if (!note) return fail(res, 'Note not found.', 404);

  if (req.body.collectionId) {
    const col = db.prepare('SELECT id FROM collections WHERE id = ? AND user_id = ?').get(req.body.collectionId, req.user.id);
    if (!col) return fail(res, 'Selected collection does not belong to your account.', 403);
  }

  const existing = db.prepare('SELECT id FROM bookmarks WHERE user_id = ? AND note_id = ?').get(req.user.id, note.id);
  const id = existing ? existing.id : makeId();

  db.prepare(`
    INSERT INTO bookmarks (id, user_id, note_id, collection_id, personal_note)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id, note_id) DO UPDATE SET
      collection_id = excluded.collection_id,
      personal_note = excluded.personal_note,
      updated_at = datetime('now')
  `).run(id, req.user.id, note.id, req.body.collectionId || null, sanitizeText(req.body.personalNote));

  return created(res, { id, note_id: note.id, collection_id: req.body.collectionId || null, personal_note: sanitizeText(req.body.personalNote) }, 'Note saved to your bookmarks.');
}));

router.put('/:id', validate(z.object({
  collectionId: z.string().nullable().optional(),
  personalNote: z.string().trim().max(1500).optional().default(''),
})), asyncHandler(async (req, res) => {
  const db = getDb();
  const bm = db.prepare('SELECT id FROM bookmarks WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!bm) return fail(res, 'Bookmark not found.', 404);

  if (req.body.collectionId) {
    const col = db.prepare('SELECT id FROM collections WHERE id = ? AND user_id = ?').get(req.body.collectionId, req.user.id);
    if (!col) return fail(res, 'Collection not found.', 403);
  }

  db.prepare(`
    UPDATE bookmarks SET collection_id = ?, personal_note = ?, updated_at = datetime('now')
    WHERE id = ? AND user_id = ?
  `).run(req.body.collectionId ?? null, sanitizeText(req.body.personalNote), bm.id, req.user.id);

  return ok(res, null, 'Bookmark updated.');
}));

router.delete('/:noteId', asyncHandler(async (req, res) => {
  const db = getDb();
  const info = db.prepare('DELETE FROM bookmarks WHERE (note_id = ? OR id = ?) AND user_id = ?')
    .run(req.params.noteId, req.params.noteId, req.user.id);
  if (info.changes === 0) return fail(res, 'Bookmark not found.', 404);
  return ok(res, null, 'Bookmark removed.');
}));

module.exports = router;
