const fs = require('node:fs');
const path = require('node:path');
const {
  CATEGORIES,
  NOTES,
  PRACTICAL_EXAMPLES,
  FLASHCARDS,
  PRACTICE_ACTIVITIES,
  INDIAN_LEGAL_REFERENCES,
} = require('../server/src/db/seedData');
const { QUIZZES } = require('../server/src/db/seedQuizzes');

const outDir = path.resolve(__dirname, '../client/src/data');
fs.mkdirSync(outDir, { recursive: true });

// Normalize deterministic IDs for clean relational lookups on mobile
const categories = CATEGORIES.map((c, idx) => ({
  id: `cat-${idx + 1}`,
  ...c,
  notes_count: NOTES.filter((n) => n.category_slug === c.slug).length,
}));
const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));

const notes = NOTES.map((n, idx) => {
  const cat = catBySlug[n.category_slug];
  return {
    id: `note-${idx + 1}`,
    slug: n.slug,
    category_id: cat.id,
    category_name: cat.name,
    category_slug: cat.slug,
    category_color: cat.color,
    category_icon: cat.icon,
    title: n.title,
    summary: n.summary,
    introduction: n.introduction,
    learning_objectives: n.learning_objectives,
    terminology: n.terminology,
    examples: n.examples,
    key_points: n.key_points,
    awareness_tips: n.awareness_tips,
    legal_references: n.legal_references,
    related_slugs: n.related_slugs,
    difficulty: n.difficulty,
    reading_time_minutes: n.reading_time_minutes,
    status: 'published',
    version: 1,
    last_verified_date: n.last_verified_date,
    views_count: 60 + idx * 17,
    updated_at: '2026-12-29T00:00:00.000Z',
    sections: n.sections.map((s, si) => ({
      id: `note-${idx + 1}-sec-${si + 1}`,
      section_order: si + 1,
      heading: s.heading,
      content: s.content,
      callout_type: s.callout_type || null,
      callout_text: s.callout_text || null,
    })),
  };
});

const examples = PRACTICAL_EXAMPLES.map((ex, idx) => ({ id: `ex-${idx + 1}`, ...ex }));
const flashcards = FLASHCARDS.map((fc, idx) => ({ id: `fc-${idx + 1}`, ...fc, sort_order: idx + 1 }));
const activities = PRACTICE_ACTIVITIES.map((a, idx) => ({ id: `act-${idx + 1}`, ...a }));
const quizzes = QUIZZES.map((qz, idx) => {
  const cat = catBySlug[qz.category_slug];
  return {
    id: `quiz-${idx + 1}`,
    slug: qz.slug,
    category_id: cat ? cat.id : null,
    category_name: cat ? cat.name : 'General',
    category_slug: cat ? cat.slug : 'general',
    title: qz.title,
    description: qz.description,
    difficulty: qz.difficulty,
    time_limit_minutes: qz.time_limit_minutes,
    passing_score: qz.passing_score,
    status: 'published',
    questions: qz.questions.map((q, qi) => ({
      id: `quiz-${idx + 1}-q-${qi + 1}`,
      question_type: q.t,
      difficulty: q.d,
      scenario_text: q.s || null,
      question_text: q.q,
      options: q.o,
      correct_option_index: q.a,
      explanation: q.e,
      topic_tag: q.tag || '',
      sort_order: qi + 1,
    })),
  };
});
const legalReferences = INDIAN_LEGAL_REFERENCES.map((r, idx) => ({ id: `law-${idx + 1}`, ...r }));

const payload = {
  categories,
  notes,
  examples,
  flashcards,
  activities,
  quizzes,
  legalReferences,
};

const outPath = path.join(outDir, 'mobileSeedData.json');
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');
console.log(`Exported mobileSeedData.json: ${categories.length} categories, ${notes.length} notes, ${examples.length} examples, ${flashcards.length} flashcards, ${activities.length} activities, ${quizzes.length} quizzes (${quizzes.reduce((s, q) => s + q.questions.length, 0)} questions), ${legalReferences.length} Indian legal refs.`);
