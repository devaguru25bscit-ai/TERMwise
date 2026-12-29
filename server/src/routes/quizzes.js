const express = require('express');
const { z } = require('zod');
const { getDb } = require('../db/database');
const { ok, fail, asyncHandler } = require('../utils/response');
const { makeId, safeJsonParse } = require('../utils/security');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

// GET /api/quizzes
router.get('/', asyncHandler(async (req, res) => {
  const db = getDb();
  const difficulty = String(req.query.difficulty || '').trim();
  const where = [`q.status = 'published'`];
  const params = [];
  if (difficulty && difficulty !== 'all') {
    where.push('q.difficulty = ?');
    params.push(difficulty);
  }
  const quizzes = db.prepare(`
    SELECT q.*, c.name AS category_name, c.slug AS category_slug,
           (SELECT COUNT(*) FROM quiz_questions qq WHERE qq.quiz_id = q.id) AS question_count
    FROM quizzes q
    LEFT JOIN note_categories c ON c.id = q.category_id
    WHERE ${where.join(' AND ')}
    ORDER BY q.created_at ASC
  `).all(...params);

  let statsMap = {};
  if (req.user) {
    db.prepare(`
      SELECT quiz_id, COUNT(*) AS attempts, MAX(percentage) AS best_percentage, MAX(passed) AS passed_ever
      FROM quiz_attempts WHERE user_id = ? GROUP BY quiz_id
    `).all(req.user.id).forEach((s) => { statsMap[s.quiz_id] = s; });
  }

  return ok(res, quizzes.map((q) => ({
    ...q,
    attempts: statsMap[q.id] ? statsMap[q.id].attempts : 0,
    best_percentage: statsMap[q.id] ? statsMap[q.id].best_percentage : null,
    passed_ever: statsMap[q.id] ? Boolean(statsMap[q.id].passed_ever) : false,
  })));
}));

// GET /api/quizzes/attempts/me
router.get('/attempts/me', requireAuth, asyncHandler(async (req, res) => {
  const db = getDb();
  const attempts = db.prepare(`
    SELECT qa.id, qa.quiz_id, qa.score, qa.total_questions, qa.percentage, qa.passed,
           qa.time_taken_seconds, qa.created_at, q.title AS quiz_title, q.slug AS quiz_slug, q.difficulty
    FROM quiz_attempts qa
    JOIN quizzes q ON q.id = qa.quiz_id
    WHERE qa.user_id = ?
    ORDER BY qa.created_at DESC
    LIMIT 50
  `).all(req.user.id).map((a) => ({ ...a, passed: Boolean(a.passed) }));
  return ok(res, attempts);
}));

// GET /api/quizzes/:slug
router.get('/:slug', asyncHandler(async (req, res) => {
  const db = getDb();
  const quiz = db.prepare(`
    SELECT q.*, c.name AS category_name
    FROM quizzes q
    LEFT JOIN note_categories c ON c.id = q.category_id
    WHERE q.slug = ? AND q.status = 'published'
  `).get(req.params.slug);
  if (!quiz) return fail(res, 'Quiz not found.', 404);

  const questions = db.prepare(`
    SELECT id, question_type, difficulty, scenario_text, question_text, options_json,
           correct_option_index, explanation, topic_tag, sort_order
    FROM quiz_questions
    WHERE quiz_id = ?
    ORDER BY sort_order ASC
  `).all(quiz.id).map((q) => ({
    id: q.id,
    question_type: q.question_type,
    difficulty: q.difficulty,
    scenario_text: q.scenario_text,
    question_text: q.question_text,
    options: safeJsonParse(q.options_json, []),
    topic_tag: q.topic_tag,
    sort_order: q.sort_order,
    // Instant educational check keys included for practice responsiveness;
    // official score calculation is always recomputed server-side on submit.
  }));

  return ok(res, { ...quiz, questions });
}));

// POST /api/quizzes/:slug/check-answer (instant single-question feedback)
router.post('/:slug/check-answer', validate(z.object({
  questionId: z.string().min(1),
  selectedIndex: z.number().int().min(0),
})), asyncHandler(async (req, res) => {
  const db = getDb();
  const q = db.prepare(`
    SELECT qq.id, qq.correct_option_index, qq.explanation
    FROM quiz_questions qq
    JOIN quizzes qz ON qz.id = qq.quiz_id
    WHERE qz.slug = ? AND qq.id = ?
  `).get(req.params.slug, req.body.questionId);
  if (!q) return fail(res, 'Question not found.', 404);
  return ok(res, {
    questionId: q.id,
    isCorrect: req.body.selectedIndex === q.correct_option_index,
    correctIndex: q.correct_option_index,
    explanation: q.explanation,
  });
}));

// POST /api/quizzes/:slug/submit
router.post('/:slug/submit', requireAuth, validate(z.object({
  answers: z.record(z.string(), z.number().int().min(0)),
  timeTakenSeconds: z.number().int().min(0).max(7200).optional().default(0),
})), asyncHandler(async (req, res) => {
  const db = getDb();
  const quiz = db.prepare(`SELECT * FROM quizzes WHERE slug = ? AND status = 'published'`).get(req.params.slug);
  if (!quiz) return fail(res, 'Quiz not found.', 404);

  const questions = db.prepare(`SELECT * FROM quiz_questions WHERE quiz_id = ? ORDER BY sort_order ASC`).all(quiz.id);
  let score = 0;
  const detailed = questions.map((q) => {
    const selected = req.body.answers[q.id];
    const isCorrect = selected === q.correct_option_index;
    if (isCorrect) score += 1;
    return {
      questionId: q.id,
      questionText: q.question_text,
      options: safeJsonParse(q.options_json, []),
      selectedIndex: selected ?? null,
      correctIndex: q.correct_option_index,
      isCorrect,
      explanation: q.explanation,
      topicTag: q.topic_tag,
    };
  });

  const total = questions.length;
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  const passed = percentage >= quiz.passing_score ? 1 : 0;
  const attemptId = makeId();

  db.prepare(`
    INSERT INTO quiz_attempts (id, user_id, quiz_id, score, total_questions, percentage, passed, time_taken_seconds, answers_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(attemptId, req.user.id, quiz.id, score, total, percentage, passed, req.body.timeTakenSeconds, JSON.stringify(detailed));

  const studyMins = Math.max(2, Math.round((req.body.timeTakenSeconds || 120) / 60));
  db.prepare(`UPDATE user_profiles SET total_study_minutes = total_study_minutes + ? WHERE user_id = ?`).run(studyMins, req.user.id);

  db.prepare(`
    INSERT INTO learning_history (id, user_id, activity_type, entity_type, entity_id, title, duration_seconds)
    VALUES (?, ?, 'quiz_completed', 'quiz', ?, ?, ?)
  `).run(
    makeId(),
    req.user.id,
    quiz.id,
    `${passed ? 'Passed' : 'Attempted'} Quiz: ${quiz.title} (${percentage}%)`,
    req.body.timeTakenSeconds || 120
  );

  return ok(res, {
    attemptId,
    quizTitle: quiz.title,
    score,
    total,
    percentage,
    passed: Boolean(passed),
    passingScore: quiz.passing_score,
    timeTakenSeconds: req.body.timeTakenSeconds,
    results: detailed,
  }, passed ? 'Great job! You passed the quiz.' : 'Quiz submitted. Review explanations and retry anytime.');
}));

module.exports = router;
