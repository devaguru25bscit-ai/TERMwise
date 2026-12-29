const express = require('express');
const { z } = require('zod');
const { getDb } = require('../db/database');
const { ok, fail, asyncHandler } = require('../utils/response');
const { makeId, safeJsonParse } = require('../utils/security');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

// Practical Examples
router.get('/examples', asyncHandler(async (req, res) => {
  const db = getDb();
  const category = String(req.query.category || '').trim();
  const risk = String(req.query.risk || '').trim();
  const where = [];
  const params = [];
  if (category && category !== 'all') {
    where.push('category_name = ?');
    params.push(category);
  }
  if (risk && risk !== 'all') {
    where.push('risk_level = ?');
    params.push(risk);
  }
  const sql = `SELECT * FROM practical_examples ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at ASC`;
  return ok(res, db.prepare(sql).all(...params));
}));

// Flashcards
router.get('/flashcards', asyncHandler(async (req, res) => {
  const db = getDb();
  const cards = db.prepare('SELECT * FROM flashcards ORDER BY sort_order ASC, term ASC').all();
  let progressMap = {};
  if (req.user) {
    db.prepare('SELECT flashcard_id, status, review_count FROM flashcard_progress WHERE user_id = ?')
      .all(req.user.id)
      .forEach((p) => { progressMap[p.flashcard_id] = p; });
  }
  const data = cards.map((c) => ({
    ...c,
    status: progressMap[c.id] ? progressMap[c.id].status : 'unlearned',
    review_count: progressMap[c.id] ? progressMap[c.id].review_count : 0,
  }));
  return ok(res, data);
}));

router.post('/flashcards/:id/progress', requireAuth, validate(z.object({
  status: z.enum(['unlearned', 'learned', 'review']),
})), asyncHandler(async (req, res) => {
  const db = getDb();
  const card = db.prepare('SELECT id, term FROM flashcards WHERE id = ?').get(req.params.id);
  if (!card) return fail(res, 'Flashcard not found.', 404);

  db.prepare(`
    INSERT INTO flashcard_progress (user_id, flashcard_id, status, review_count, last_reviewed_at)
    VALUES (?, ?, ?, 1, datetime('now'))
    ON CONFLICT(user_id, flashcard_id) DO UPDATE SET
      status = excluded.status,
      review_count = flashcard_progress.review_count + 1,
      last_reviewed_at = datetime('now')
  `).run(req.user.id, card.id, req.body.status);

  db.prepare(`
    INSERT INTO learning_history (id, user_id, activity_type, entity_type, entity_id, title, duration_seconds)
    VALUES (?, ?, 'flashcard_review', 'flashcard', ?, ?, 30)
  `).run(makeId(), req.user.id, card.id, `Reviewed flashcard: ${card.term} (${req.body.status})`);

  return ok(res, { flashcard_id: card.id, status: req.body.status }, 'Flashcard status saved.');
}));

// Practice Activities
router.get('/activities', asyncHandler(async (req, res) => {
  const db = getDb();
  const activities = db.prepare('SELECT * FROM practice_activities ORDER BY created_at ASC').all();
  let bestScores = {};
  if (req.user) {
    db.prepare(`
      SELECT activity_id, MAX(score) AS best_score, COUNT(*) AS attempts
      FROM practice_submissions WHERE user_id = ? GROUP BY activity_id
    `).all(req.user.id).forEach((r) => { bestScores[r.activity_id] = r; });
  }
  const data = activities.map((a) => ({
    ...a,
    tasks: safeJsonParse(a.tasks_json, []).map(({ correctIndex, ...rest }) => rest),
    best_score: bestScores[a.id] ? bestScores[a.id].best_score : null,
    attempts: bestScores[a.id] ? bestScores[a.id].attempts : 0,
  }));
  return ok(res, data);
}));

router.post('/activities/:id/submit', requireAuth, validate(z.object({
  answers: z.record(z.string(), z.number().int().min(0)),
})), asyncHandler(async (req, res) => {
  const db = getDb();
  const activity = db.prepare('SELECT * FROM practice_activities WHERE id = ?').get(req.params.id);
  if (!activity) return fail(res, 'Practice activity not found.', 404);

  const tasks = safeJsonParse(activity.tasks_json, []);
  let correctCount = 0;
  const feedback = tasks.map((task) => {
    const selected = req.body.answers[task.id];
    const isCorrect = selected === task.correctIndex;
    if (isCorrect) correctCount += 1;
    return {
      id: task.id,
      selectedIndex: selected ?? null,
      correctIndex: task.correctIndex,
      isCorrect,
      explanation: task.explanation,
    };
  });

  const score = tasks.length > 0 ? Math.round((correctCount / tasks.length) * activity.max_score) : 0;

  db.prepare(`
    INSERT INTO practice_submissions (id, user_id, activity_id, score, max_score, answers_json)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(makeId(), req.user.id, activity.id, score, activity.max_score, JSON.stringify(feedback));

  db.prepare(`UPDATE user_profiles SET total_study_minutes = total_study_minutes + 5 WHERE user_id = ?`).run(req.user.id);
  db.prepare(`
    INSERT INTO learning_history (id, user_id, activity_type, entity_type, entity_id, title, duration_seconds)
    VALUES (?, ?, 'practice_completed', 'activity', ?, ?, 300)
  `).run(makeId(), req.user.id, activity.id, `Completed practice: ${activity.title} (${score}/${activity.max_score})`);

  return ok(res, { score, max_score: activity.max_score, correctCount, total: tasks.length, feedback }, 'Activity graded!');
}));

// Indian Legal Awareness References
router.get('/legal-references', asyncHandler(async (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM legal_references ORDER BY sort_order ASC').all();
  const data = rows.map((r) => ({
    ...r,
    important_provisions: safeJsonParse(r.important_provisions_json, []),
    practical_examples: safeJsonParse(r.practical_examples_json, []),
    rights_responsibilities: safeJsonParse(r.rights_responsibilities_json, { rights: [], responsibilities: [] }),
    lawful_next_steps: safeJsonParse(r.lawful_next_steps_json, []),
  }));
  return ok(res, data);
}));

module.exports = router;
