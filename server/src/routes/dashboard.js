const express = require('express');
const { z } = require('zod');
const { getDb } = require('../db/database');
const { ok, created, asyncHandler } = require('../utils/response');
const { makeId, sanitizeText } = require('../utils/security');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

// Public platform stats (used on Landing page hero)
router.get('/public-stats', asyncHandler(async (_req, res) => {
  const db = getDb();
  const stats = {
    categories: db.prepare('SELECT COUNT(*) AS c FROM note_categories').get().c,
    notes: db.prepare(`SELECT COUNT(*) AS c FROM educational_notes WHERE status = 'published'`).get().c,
    quizzes: db.prepare(`SELECT COUNT(*) AS c FROM quizzes WHERE status = 'published'`).get().c,
    questions: db.prepare('SELECT COUNT(*) AS c FROM quiz_questions').get().c,
    examples: db.prepare('SELECT COUNT(*) AS c FROM practical_examples').get().c,
    flashcards: db.prepare('SELECT COUNT(*) AS c FROM flashcards').get().c,
    activities: db.prepare('SELECT COUNT(*) AS c FROM practice_activities').get().c,
    legalRefs: db.prepare('SELECT COUNT(*) AS c FROM legal_references').get().c,
    learners: db.prepare(`SELECT COUNT(*) AS c FROM users WHERE role = 'student'`).get().c,
  };
  return ok(res, stats);
}));

// Student Dashboard (authenticated, live DB data)
router.get('/student', requireAuth, asyncHandler(async (req, res) => {
  const db = getDb();
  const userId = req.user.id;

  const totalPublishedNotes = db.prepare(`SELECT COUNT(*) AS c FROM educational_notes WHERE status = 'published'`).get().c;
  const notesOpened = db.prepare('SELECT COUNT(*) AS c FROM user_progress WHERE user_id = ?').get(userId).c;
  const notesCompleted = db.prepare('SELECT COUNT(*) AS c FROM user_progress WHERE user_id = ? AND completed = 1').get(userId).c;
  const completedQuizzes = db.prepare('SELECT COUNT(DISTINCT quiz_id) AS c FROM quiz_attempts WHERE user_id = ? AND passed = 1').get(userId).c;
  const totalQuizzes = db.prepare(`SELECT COUNT(*) AS c FROM quizzes WHERE status = 'published'`).get().c;
  const quizAttemptsCount = db.prepare('SELECT COUNT(*) AS c FROM quiz_attempts WHERE user_id = ?').get(userId).c;
  const avgQuizScore = db.prepare('SELECT ROUND(AVG(percentage)) AS avg_score FROM quiz_attempts WHERE user_id = ?').get(userId).avg_score || 0;
  const savedNotes = db.prepare('SELECT COUNT(*) AS c FROM bookmarks WHERE user_id = ?').get(userId).c;
  const flashcardsLearned = db.prepare(`SELECT COUNT(*) AS c FROM flashcard_progress WHERE user_id = ? AND status = 'learned'`).get(userId).c;
  const totalFlashcards = db.prepare('SELECT COUNT(*) AS c FROM flashcards').get().c;
  const practiceDone = db.prepare('SELECT COUNT(DISTINCT activity_id) AS c FROM practice_submissions WHERE user_id = ?').get(userId).c;
  const totalPractice = db.prepare('SELECT COUNT(*) AS c FROM practice_activities').get().c;

  const progressPercentage = totalPublishedNotes > 0
    ? Math.min(100, Math.round(((notesCompleted * 0.6) + ((completedQuizzes / Math.max(1, totalQuizzes)) * totalPublishedNotes * 0.25) + ((flashcardsLearned / Math.max(1, totalFlashcards)) * totalPublishedNotes * 0.15)) / totalPublishedNotes * 100))
    : 0;

  // Continue learning (in-progress notes)
  const continueLearning = db.prepare(`
    SELECT n.id, n.slug, n.title, n.difficulty, n.reading_time_minutes,
           c.name AS category_name, c.color AS category_color,
           up.progress_percent, up.completed, up.last_opened_at
    FROM user_progress up
    JOIN educational_notes n ON n.id = up.note_id
    JOIN note_categories c ON c.id = n.category_id
    WHERE up.user_id = ? AND up.completed = 0
    ORDER BY up.last_opened_at DESC
    LIMIT 3
  `).all(userId);

  // Recommended topics (published notes user hasn't completed yet)
  const recommendedTopics = db.prepare(`
    SELECT n.id, n.slug, n.title, n.summary, n.difficulty, n.reading_time_minutes,
           c.name AS category_name, c.color AS category_color
    FROM educational_notes n
    JOIN note_categories c ON c.id = n.category_id
    LEFT JOIN user_progress up ON up.note_id = n.id AND up.user_id = ?
    WHERE n.status = 'published' AND (up.completed IS NULL OR up.completed = 0)
    ORDER BY c.sort_order ASC
    LIMIT 4
  `).all(userId);

  // Recent learning activity
  const recentActivity = db.prepare(`
    SELECT id, activity_type, entity_type, title, duration_seconds, created_at
    FROM learning_history
    WHERE user_id = ?
    ORDER BY created_at DESC
    LIMIT 8
  `).all(userId);

  // Weekly activity chart (last 7 days)
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weeklyActivity = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const isoDate = d.toISOString().slice(0, 10);
    const stats = db.prepare(`
      SELECT COUNT(*) AS actions, COALESCE(SUM(duration_seconds), 0) AS secs
      FROM learning_history
      WHERE user_id = ? AND date(created_at) = ?
    `).get(userId, isoDate);
    weeklyActivity.push({
      date: isoDate,
      day: dayNames[d.getDay()],
      minutes: Math.round((stats.secs || 0) / 60),
      actions: stats.actions || 0,
    });
  }

  // Quiz performance over time
  const quizTrend = db.prepare(`
    SELECT qa.percentage, q.title AS quiz_title, date(qa.created_at) AS date
    FROM quiz_attempts qa
    JOIN quizzes q ON q.id = qa.quiz_id
    WHERE qa.user_id = ?
    ORDER BY qa.created_at ASC
    LIMIT 10
  `).all(userId);

  return ok(res, {
    summary: {
      totalPublishedNotes,
      notesOpened,
      notesCompleted,
      completedQuizzes,
      totalQuizzes,
      quizAttemptsCount,
      avgQuizScore,
      savedNotes,
      flashcardsLearned,
      totalFlashcards,
      practiceDone,
      totalPractice,
      progressPercentage,
      streakDays: req.user.streak_days || 1,
      totalStudyMinutes: req.user.total_study_minutes || 0,
    },
    continueLearning,
    recommendedTopics,
    recentActivity,
    weeklyActivity,
    quizTrend,
  });
}));

// Public feedback / contact submission
router.post('/feedback', validate(z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  category: z.enum(['general', 'content', 'bug', 'legal_update', 'suggestion']).optional().default('general'),
  subject: z.string().trim().min(3).max(140),
  message: z.string().trim().min(10).max(2000),
})), asyncHandler(async (req, res) => {
  const db = getDb();
  const id = makeId();
  db.prepare(`
    INSERT INTO feedback (id, user_id, name, email, category, subject, message, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'open')
  `).run(
    id,
    req.user ? req.user.id : null,
    sanitizeText(req.body.name),
    req.body.email.toLowerCase(),
    req.body.category,
    sanitizeText(req.body.subject),
    sanitizeText(req.body.message)
  );
  return created(res, { id }, 'Thank you! Your feedback has been submitted to the Termwise team.');
}));

module.exports = router;
