const { getDb } = require('./database');
const { migrate } = require('./schema');
const { hashPassword, makeId, getInitials } = require('../utils/security');
const {
  CATEGORIES,
  NOTES,
  PRACTICAL_EXAMPLES,
  FLASHCARDS,
  PRACTICE_ACTIVITIES,
  INDIAN_LEGAL_REFERENCES,
} = require('./seedData');
const { QUIZZES, totalQuestions } = require('./seedQuizzes');

function runSeed() {
  const db = getDb();
  migrate(db);

  // 1. Seed Admin & Student Demo Accounts (idempotent)
  const ensureUser = (email, password, role, fullName, bio, institution, goal, level, streak, minutes) => {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) return existing.id;
    const id = makeId();
    db.prepare(`
      INSERT INTO users (id, email, password_hash, role, email_verified, is_active)
      VALUES (?, ?, ?, ?, 1, 1)
    `).run(id, email, hashPassword(password), role);

    db.prepare(`
      INSERT INTO user_profiles (user_id, full_name, bio, institution, learning_goal, preferred_level, avatar_initials, streak_days, total_study_minutes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, fullName, bio, institution, goal, level, getInitials(fullName), streak, minutes);
    return id;
  };

  const adminId = ensureUser(
    'admin@termwise.edu',
    'Admin@Termwise2026!',
    'admin',
    'Dr. Ananya Rao',
    'Platform Administrator & Legal Education Editor at Termwise.',
    'Termwise Academic Council',
    'Maintain accurate, accessible legal awareness resources',
    'advanced',
    12,
    420
  );

  const studentId = ensureUser(
    'student@termwise.edu',
    'Student@Termwise2026!',
    'student',
    'Aarav Sharma',
    'Undergraduate student exploring digital privacy, consumer rights, and fair online contracts.',
    'National Digital Literacy Forum',
    'Understand everyday online agreements and spot dark patterns',
    'beginner',
    5,
    145
  );

  // 2. Seed Categories
  const categoryMap = {};
  const upsertCategory = db.prepare(`
    INSERT INTO note_categories (id, slug, name, description, icon, color, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      name = excluded.name,
      description = excluded.description,
      icon = excluded.icon,
      color = excluded.color,
      sort_order = excluded.sort_order,
      updated_at = datetime('now')
  `);

  for (const cat of CATEGORIES) {
    const existing = db.prepare('SELECT id FROM note_categories WHERE slug = ?').get(cat.slug);
    const id = existing ? existing.id : makeId();
    upsertCategory.run(id, cat.slug, cat.name, cat.description, cat.icon, cat.color, cat.sort_order);
    categoryMap[cat.slug] = id;
  }

  // 3. Seed Educational Notes + Sections + Versions
  const noteIdMap = {};
  for (const note of NOTES) {
    const catId = categoryMap[note.category_slug];
    const existing = db.prepare('SELECT id FROM educational_notes WHERE slug = ?').get(note.slug);
    const noteId = existing ? existing.id : makeId();
    noteIdMap[note.slug] = noteId;

    if (!existing) {
      db.prepare(`
        INSERT INTO educational_notes (
          id, category_id, slug, title, summary, introduction,
          learning_objectives_json, terminology_json, examples_json,
          key_points_json, awareness_tips_json, legal_references_json,
          related_slugs_json, difficulty, reading_time_minutes, status,
          version, last_verified_date, views_count, author_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', 1, ?, ?, ?)
      `).run(
        noteId,
        catId,
        note.slug,
        note.title,
        note.summary,
        note.introduction,
        JSON.stringify(note.learning_objectives),
        JSON.stringify(note.terminology),
        JSON.stringify(note.examples),
        JSON.stringify(note.key_points),
        JSON.stringify(note.awareness_tips),
        JSON.stringify(note.legal_references),
        JSON.stringify(note.related_slugs),
        note.difficulty,
        note.reading_time_minutes,
        note.last_verified_date,
        Math.floor(40 + Math.random() * 180),
        adminId
      );

      const insertSection = db.prepare(`
        INSERT INTO note_sections (id, note_id, section_order, heading, content, callout_type, callout_text)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      note.sections.forEach((sec, idx) => {
        insertSection.run(makeId(), noteId, idx + 1, sec.heading, sec.content, sec.callout_type || null, sec.callout_text || null);
      });

      db.prepare(`
        INSERT INTO note_versions (id, note_id, version, title, summary, change_note, edited_by)
        VALUES (?, ?, 1, ?, ?, 'Initial verified educational release', ?)
      `).run(makeId(), noteId, note.title, note.summary, adminId);
    }
  }

  // 4. Seed Practical Examples
  for (const ex of PRACTICAL_EXAMPLES) {
    db.prepare(`
      INSERT INTO practical_examples (
        id, slug, category_name, title, situation, clause_text,
        simple_meaning, user_impact, awareness_considerations,
        lawful_next_steps, risk_level, source_label
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(slug) DO NOTHING
    `).run(
      makeId(),
      ex.slug,
      ex.category_name,
      ex.title,
      ex.situation,
      ex.clause_text,
      ex.simple_meaning,
      ex.user_impact,
      ex.awareness_considerations,
      ex.lawful_next_steps,
      ex.risk_level,
      ex.source_label
    );
  }

  // 5. Seed Flashcards
  FLASHCARDS.forEach((fc, idx) => {
    db.prepare(`
      INSERT INTO flashcards (id, term, category_name, definition, example, tip, difficulty, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(term) DO NOTHING
    `).run(makeId(), fc.term, fc.category_name, fc.definition, fc.example, fc.tip || '', fc.difficulty, idx + 1);
  });

  // 6. Seed Practice Activities
  for (const pa of PRACTICE_ACTIVITIES) {
    db.prepare(`
      INSERT INTO practice_activities (
        id, slug, activity_type, title, description, difficulty,
        prompt_text, document_excerpt, tasks_json, max_score
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(slug) DO NOTHING
    `).run(
      makeId(),
      pa.slug,
      pa.activity_type,
      pa.title,
      pa.description,
      pa.difficulty,
      pa.prompt_text,
      pa.document_excerpt,
      JSON.stringify(pa.tasks),
      pa.max_score
    );
  }

  // 7. Seed Quizzes & 105 Questions
  const quizIdMap = {};
  for (const quiz of QUIZZES) {
    const existing = db.prepare('SELECT id FROM quizzes WHERE slug = ?').get(quiz.slug);
    const quizId = existing ? existing.id : makeId();
    quizIdMap[quiz.slug] = quizId;

    if (!existing) {
      db.prepare(`
        INSERT INTO quizzes (id, slug, category_id, title, description, difficulty, time_limit_minutes, passing_score, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published')
      `).run(
        quizId,
        quiz.slug,
        categoryMap[quiz.category_slug] || null,
        quiz.title,
        quiz.description,
        quiz.difficulty,
        quiz.time_limit_minutes,
        quiz.passing_score
      );

      const insertQ = db.prepare(`
        INSERT INTO quiz_questions (
          id, quiz_id, question_type, difficulty, scenario_text,
          question_text, options_json, correct_option_index,
          explanation, topic_tag, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      quiz.questions.forEach((q, idx) => {
        insertQ.run(
          makeId(),
          quizId,
          q.t,
          q.d,
          q.s || null,
          q.q,
          JSON.stringify(q.o),
          q.a,
          q.e,
          q.tag || '',
          idx + 1
        );
      });
    }
  }

  // 8. Seed Indian Legal References
  for (const ref of INDIAN_LEGAL_REFERENCES) {
    db.prepare(`
      INSERT INTO legal_references (
        id, slug, jurisdiction, act_name, short_code, year_enacted,
        commencement_status, simple_explanation, important_provisions_json,
        practical_examples_json, rights_responsibilities_json,
        lawful_next_steps_json, official_url, source_authority,
        last_verified_date, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(slug) DO NOTHING
    `).run(
      makeId(),
      ref.slug,
      ref.jurisdiction,
      ref.act_name,
      ref.short_code,
      ref.year_enacted,
      ref.commencement_status,
      ref.simple_explanation,
      JSON.stringify(ref.important_provisions),
      JSON.stringify(ref.practical_examples),
      JSON.stringify(ref.rights_responsibilities),
      JSON.stringify(ref.lawful_next_steps),
      ref.official_url,
      ref.source_authority,
      ref.last_verified_date,
      ref.sort_order
    );
  }

  // 9. Seed Realistic Student Activity (only if student has no progress yet)
  const existingProg = db.prepare('SELECT COUNT(*) as c FROM user_progress WHERE user_id = ?').get(studentId).c;
  if (existingProg === 0) {
    const colId = makeId();
    db.prepare(`INSERT INTO collections (id, user_id, name, description, color) VALUES (?, ?, ?, ?, ?)`).run(
      colId,
      studentId,
      'Exam Revision Essentials',
      'Core notes saved for digital literacy coursework',
      '#1d4ed8'
    );

    const starterNotes = [
      { slug: 'why-online-terms-matter', pct: 100, done: 1, sec: 420, note: 'Remember Ctrl+F checklist for exams.' },
      { slug: 'privacy-policies-decoded', pct: 100, done: 1, sec: 510, note: 'Key distinction: Data Fiduciary vs Data Processor.' },
      { slug: 'ecommerce-legal-awareness-guide', pct: 65, done: 0, sec: 300, note: 'Review all 13 dark patterns before quiz.' },
    ];
    for (const item of starterNotes) {
      const nid = noteIdMap[item.slug];
      if (!nid) continue;
      db.prepare(`
        INSERT OR IGNORE INTO user_progress (user_id, note_id, progress_percent, completed, time_spent_seconds, last_opened_at, completed_at)
        VALUES (?, ?, ?, ?, ?, datetime('now', '-1 day'), ?)
      `).run(studentId, nid, item.pct, item.done, item.sec, item.done ? new Date().toISOString() : null);

      db.prepare(`
        INSERT OR IGNORE INTO bookmarks (id, user_id, note_id, collection_id, personal_note)
        VALUES (?, ?, ?, ?, ?)
      `).run(makeId(), studentId, nid, colId, item.note);
    }

    // Seed one quiz attempt
    const qzId = quizIdMap['terms-conditions-fundamentals'];
    if (qzId) {
      db.prepare(`
        INSERT INTO quiz_attempts (id, user_id, quiz_id, score, total_questions, percentage, passed, time_taken_seconds, answers_json, created_at)
        VALUES (?, ?, ?, 15, 18, 83, 1, 315, '[]', datetime('now', '-2 days'))
      `).run(makeId(), studentId, qzId);
    }

    // Seed a few flashcard reviews
    const fcs = db.prepare('SELECT id FROM flashcards LIMIT 5').all();
    fcs.forEach((fc, idx) => {
      db.prepare(`
        INSERT OR IGNORE INTO flashcard_progress (user_id, flashcard_id, status, review_count)
        VALUES (?, ?, ?, ?)
      `).run(studentId, fc.id, idx < 3 ? 'learned' : 'review', idx + 1);
    });

    // Seed weekly learning history across past 6 days
    const historyItems = [
      { day: '-5 days', type: 'note_completed', entity: 'note', title: 'Completed: Understanding Online Terms and Conditions', dur: 420 },
      { day: '-4 days', type: 'flashcard_review', entity: 'flashcard', title: 'Reviewed 5 Legal Terminology Flashcards', dur: 240 },
      { day: '-3 days', type: 'note_completed', entity: 'note', title: 'Completed: Privacy Policies Decoded', dur: 510 },
      { day: '-2 days', type: 'quiz_completed', entity: 'quiz', title: 'Passed Quiz: Terms & Conditions Fundamentals (83%)', dur: 315 },
      { day: '-1 day', type: 'note_opened', entity: 'note', title: 'Reading: E-commerce Legal Awareness & Dark Patterns', dur: 300 },
    ];
    for (const h of historyItems) {
      db.prepare(`
        INSERT INTO learning_history (id, user_id, activity_type, entity_type, title, duration_seconds, created_at)
        VALUES (?, ?, ?, ?, ?, ?, datetime('now', ?))
      `).run(makeId(), studentId, h.type, h.entity, h.title, h.dur, h.day);
    }

    // Sample feedback entry for admin dashboard
    const fbCount = db.prepare('SELECT COUNT(*) as c FROM feedback').get().c;
    if (fbCount === 0) {
      db.prepare(`
        INSERT INTO feedback (id, user_id, name, email, category, subject, message, status)
        VALUES (?, ?, ?, ?, 'content', 'Clear Dark Patterns Examples', 'The basket sneaking and subscription trap walkthroughs made the Consumer Protection guidelines easy to understand.', 'open')
      `).run(makeId(), studentId, 'Aarav Sharma', 'student@termwise.edu');
    }
  }

  console.log(`[Termwise DB] Seed complete: ${CATEGORIES.length} categories, ${NOTES.length} notes, ${PRACTICAL_EXAMPLES.length} examples, ${FLASHCARDS.length} flashcards, ${PRACTICE_ACTIVITIES.length} activities, ${QUIZZES.length} quizzes (${totalQuestions} questions), ${INDIAN_LEGAL_REFERENCES.length} Indian legal references.`);
}

if (require.main === module) {
  runSeed();
}

module.exports = { runSeed };
