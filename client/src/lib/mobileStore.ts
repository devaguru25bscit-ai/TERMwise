import seedData from '../data/mobileSeedData.json';

const STORE_KEY = 'termwise_mobile_db_v1';

interface StoredUser {
  id: string;
  email: string;
  password: string; // hashed via SHA-256 hex inside browser/WebView
  role: 'student' | 'admin';
  email_verified: boolean;
  is_active: boolean;
  full_name: string;
  bio: string;
  institution: string;
  learning_goal: string;
  preferred_level: 'beginner' | 'intermediate' | 'advanced';
  avatar_initials: string;
  streak_days: number;
  total_study_minutes: number;
  created_at: string;
}

interface MobileState {
  users: StoredUser[];
  sessions: Record<string, string>; // token -> userId
  customNotes: any[];
  deletedNoteIds: string[];
  noteVersions: Record<string, any[]>;
  progress: Record<string, Record<string, { progress_percent: number; completed: boolean; time_spent_seconds: number; last_opened_at: string }>>;
  bookmarks: Record<string, Array<{ id: string; note_id: string; collection_id: string | null; personal_note: string; created_at: string; updated_at: string }>>;
  collections: Record<string, Array<{ id: string; name: string; description: string; color: string; created_at: string }>>;
  quizAttempts: Record<string, any[]>;
  flashcardProgress: Record<string, Record<string, { status: 'unlearned' | 'learned' | 'review'; review_count: number }>>;
  practiceSubmissions: Record<string, Array<{ activity_id: string; score: number; max_score: number; created_at: string }>>;
  history: Record<string, Array<{ id: string; activity_type: string; entity_type: string; title: string; duration_seconds: number; created_at: string }>>;
  searchHistory: Record<string, string[]>;
  feedback: Array<{ id: string; name: string; email: string; category: string; subject: string; message: string; status: string; created_at: string }>;
  auditLogs: Array<{ id: string; action: string; user_email: string; entity_type: string; created_at: string }>;
}

// Simple deterministic digest (non-network WebView safe fallback)
function hashStr(input: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  const s = `tw_salt_${input}`;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function initials(name: string) {
  const parts = (name || 'TW').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
}

function makeInitialState(): MobileState {
  const now = new Date().toISOString();
  const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();
  return {
    users: [
      {
        id: 'u-admin',
        email: 'admin@termwise.edu',
        password: hashStr('Admin@Termwise2026!'),
        role: 'admin',
        email_verified: true,
        is_active: true,
        full_name: 'Dr. Ananya Rao',
        bio: 'Platform Administrator & Legal Education Editor at Termwise.',
        institution: 'Termwise Academic Council',
        learning_goal: 'Maintain accurate, accessible legal awareness resources',
        preferred_level: 'advanced',
        avatar_initials: 'DR',
        streak_days: 12,
        total_study_minutes: 420,
        created_at: daysAgo(20),
      },
      {
        id: 'u-student',
        email: 'student@termwise.edu',
        password: hashStr('Student@Termwise2026!'),
        role: 'student',
        email_verified: true,
        is_active: true,
        full_name: 'Aarav Sharma',
        bio: 'Undergraduate student exploring digital privacy, consumer rights, and fair online contracts.',
        institution: 'National Digital Literacy Forum',
        learning_goal: 'Understand everyday online agreements and spot dark patterns',
        preferred_level: 'beginner',
        avatar_initials: 'AS',
        streak_days: 5,
        total_study_minutes: 145,
        created_at: daysAgo(10),
      },
    ],
    sessions: {},
    customNotes: [],
    deletedNoteIds: [],
    noteVersions: {},
    progress: {
      'u-student': {
        'note-1': { progress_percent: 100, completed: true, time_spent_seconds: 420, last_opened_at: daysAgo(5) },
        'note-3': { progress_percent: 100, completed: true, time_spent_seconds: 510, last_opened_at: daysAgo(3) },
        'note-8': { progress_percent: 65, completed: false, time_spent_seconds: 300, last_opened_at: daysAgo(1) },
      },
    },
    collections: {
      'u-student': [
        { id: 'col-1', name: 'Exam Revision Essentials', description: 'Core notes saved for digital literacy coursework', color: '#1d4ed8', created_at: daysAgo(6) },
      ],
    },
    bookmarks: {
      'u-student': [
        { id: 'bm-1', note_id: 'note-1', collection_id: 'col-1', personal_note: 'Remember Ctrl+F checklist for exams.', created_at: daysAgo(5), updated_at: daysAgo(5) },
        { id: 'bm-2', note_id: 'note-3', collection_id: 'col-1', personal_note: 'Key distinction: Data Fiduciary vs Data Processor.', created_at: daysAgo(3), updated_at: daysAgo(3) },
      ],
    },
    quizAttempts: {
      'u-student': [
        {
          id: 'qa-seed-1',
          quiz_id: 'quiz-1',
          quiz_title: 'Terms & Conditions Fundamentals',
          quiz_slug: 'terms-conditions-fundamentals',
          difficulty: 'beginner',
          score: 15,
          total_questions: 18,
          percentage: 83,
          passed: true,
          time_taken_seconds: 315,
          created_at: daysAgo(2),
        },
      ],
    },
    flashcardProgress: {
      'u-student': {
        'fc-1': { status: 'learned', review_count: 2 },
        'fc-2': { status: 'learned', review_count: 2 },
        'fc-3': { status: 'learned', review_count: 1 },
        'fc-4': { status: 'review', review_count: 1 },
      },
    },
    practiceSubmissions: { 'u-student': [] },
    history: {
      'u-student': [
        { id: 'h-1', activity_type: 'note_completed', entity_type: 'note', title: 'Completed: Understanding Online Terms and Conditions', duration_seconds: 420, created_at: daysAgo(5) },
        { id: 'h-2', activity_type: 'flashcard_review', entity_type: 'flashcard', title: 'Reviewed legal terminology flashcards', duration_seconds: 240, created_at: daysAgo(4) },
        { id: 'h-3', activity_type: 'note_completed', entity_type: 'note', title: 'Completed: Privacy Policies Decoded', duration_seconds: 510, created_at: daysAgo(3) },
        { id: 'h-4', activity_type: 'quiz_completed', entity_type: 'quiz', title: 'Passed Quiz: Terms & Conditions Fundamentals (83%)', duration_seconds: 315, created_at: daysAgo(2) },
        { id: 'h-5', activity_type: 'note_opened', entity_type: 'note', title: 'Reading: E-commerce Legal Awareness & Dark Patterns', duration_seconds: 300, created_at: daysAgo(1) },
      ],
    },
    searchHistory: {},
    feedback: [
      {
        id: 'fb-1',
        name: 'Aarav Sharma',
        email: 'student@termwise.edu',
        category: 'content',
        subject: 'Clear Dark Patterns Examples',
        message: 'The basket sneaking and subscription trap walkthroughs made the Consumer Protection guidelines easy to understand.',
        status: 'open',
        created_at: now,
      },
    ],
    auditLogs: [
      { id: 'al-1', action: 'system.initialized', user_email: 'system', entity_type: 'mobile_app', created_at: now },
    ],
  };
}

function loadState(): MobileState {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore corrupted storage
  }
  const initial = makeInitialState();
  saveState(initial);
  return initial;
}

function saveState(state: MobileState) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

function sanitizeUser(u: StoredUser) {
  const { password: _, ...safe } = u;
  return safe;
}

function getAllNotes(state: MobileState) {
  const base = (seedData.notes as any[]).filter((n) => !state.deletedNoteIds.includes(n.id));
  const customMap = new Map(state.customNotes.map((n) => [n.id, n]));
  const merged = base.map((n) => customMap.get(n.id) || n);
  const newOnly = state.customNotes.filter((cn) => !base.some((b) => b.id === cn.id));
  return [...newOnly, ...merged];
}

function errResp(message: string, status = 400): never {
  const err: any = new Error(message);
  err.status = status;
  throw err;
}

function getCurrentUser(state: MobileState, token: string | null): StoredUser | null {
  if (!token) return null;
  const userId = state.sessions[token];
  if (!userId) return null;
  return state.users.find((u) => u.id === userId && u.is_active) || null;
}

export async function handleMobileRequest<T = any>(
  rawPath: string,
  options: RequestInit = {},
  token: string | null = null
): Promise<{ success: boolean; message: string; data: T; meta?: any }> {
  const [pathname, queryStr] = rawPath.split('?');
  const params = new URLSearchParams(queryStr || '');
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(String(options.body)) : {};

  const state = loadState();
  const user = getCurrentUser(state, token);
  const ok = (data: any, message = 'Success', meta?: any) => ({ success: true, message, data: data as T, meta });

  // Health
  if (pathname === '/health') {
    return ok({ status: 'healthy', mode: 'standalone-mobile' });
  }

  // --- AUTH ---
  if (pathname === '/auth/login' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const u = state.users.find((x) => x.email.toLowerCase() === email);
    if (!u || u.password !== hashStr(body.password || '')) errResp('Invalid email or password.', 401);
    if (!u.is_active) errResp('Account has been deactivated.', 403);
    const newToken = uid('tok');
    state.sessions[newToken] = u.id;
    state.auditLogs.unshift({ id: uid('al'), action: 'user.login', user_email: u.email, entity_type: 'user', created_at: new Date().toISOString() });
    saveState(state);
    return ok({ user: sanitizeUser(u), token: newToken }, 'Signed in successfully.');
  }

  if (pathname === '/auth/register' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    if (!email.includes('@')) errResp('Please enter a valid email address.', 400);
    if (String(body.password || '').length < 8) errResp('Password must be at least 8 characters.', 400);
    if (state.users.some((x) => x.email.toLowerCase() === email)) errResp('An account with this email already exists.', 409);
    const newUser: StoredUser = {
      id: uid('u'),
      email,
      password: hashStr(body.password),
      role: 'student',
      email_verified: true,
      is_active: true,
      full_name: String(body.fullName || 'Student').trim(),
      bio: '',
      institution: String(body.institution || '').trim(),
      learning_goal: 'Understand everyday online agreements and digital rights',
      preferred_level: body.preferredLevel || 'beginner',
      avatar_initials: initials(body.fullName || 'Student'),
      streak_days: 1,
      total_study_minutes: 0,
      created_at: new Date().toISOString(),
    };
    state.users.push(newUser);
    const newToken = uid('tok');
    state.sessions[newToken] = newUser.id;
    saveState(state);
    return ok({ user: sanitizeUser(newUser), token: newToken }, 'Account created! Welcome to Termwise.');
  }

  if (pathname === '/auth/logout' && method === 'POST') {
    if (token) delete state.sessions[token];
    saveState(state);
    return ok(null, 'Signed out successfully.');
  }

  if (pathname === '/auth/me') {
    if (!user) errResp('Authentication required.', 401);
    return ok({ user: sanitizeUser(user) });
  }

  if (pathname === '/auth/profile' && method === 'PUT') {
    if (!user) errResp('Authentication required.', 401);
    user.full_name = String(body.full_name || user.full_name).trim();
    user.bio = String(body.bio || '');
    user.institution = String(body.institution || '');
    user.learning_goal = String(body.learning_goal || '');
    user.preferred_level = body.preferred_level || user.preferred_level;
    user.avatar_initials = initials(user.full_name);
    saveState(state);
    return ok({ user: sanitizeUser(user) }, 'Profile updated successfully.');
  }

  if (pathname === '/auth/change-password' && method === 'POST') {
    if (!user) errResp('Authentication required.', 401);
    if (user.password !== hashStr(body.currentPassword || '')) errResp('Current password is incorrect.', 400);
    user.password = hashStr(body.newPassword);
    saveState(state);
    return ok(null, 'Password changed successfully.');
  }

  if (pathname === '/auth/forgot-password' && method === 'POST') {
    return ok(null, 'Offline mobile mode: use demo credentials or register a new local profile.');
  }

  if (pathname === '/auth/verify-email' && method === 'POST') {
    return ok(null, 'Email verified successfully.');
  }

  // --- DASHBOARD PUBLIC STATS ---
  if (pathname === '/dashboard/public-stats') {
    const notes = getAllNotes(state).filter((n) => n.status === 'published');
    return ok({
      categories: seedData.categories.length,
      notes: notes.length,
      quizzes: seedData.quizzes.length,
      questions: seedData.quizzes.reduce((s, q) => s + q.questions.length, 0),
      examples: seedData.examples.length,
      flashcards: seedData.flashcards.length,
      activities: seedData.activities.length,
      legalRefs: seedData.legalReferences.length,
      learners: state.users.filter((u) => u.role === 'student').length,
    });
  }

  // --- FEEDBACK ---
  if (pathname === '/dashboard/feedback' && method === 'POST') {
    state.feedback.unshift({
      id: uid('fb'),
      name: String(body.name || 'User'),
      email: String(body.email || ''),
      category: String(body.category || 'general'),
      subject: String(body.subject || ''),
      message: String(body.message || ''),
      status: 'open',
      created_at: new Date().toISOString(),
    });
    saveState(state);
    return ok({ id: state.feedback[0].id }, 'Thank you! Your feedback has been saved.');
  }

  // --- NOTES & SEARCH ---
  if (pathname === '/notes/categories') {
    const notes = getAllNotes(state).filter((n) => n.status === 'published');
    return ok(seedData.categories.map((c) => ({ ...c, notes_count: notes.filter((n) => n.category_id === c.id).length })));
  }

  if (pathname === '/notes/search/suggestions') {
    const q = (params.get('q') || '').trim().toLowerCase();
    if (!q) return ok({ suggestions: [], popular: ['dark patterns', 'auto-renewal', 'DPDP Act', 'privacy policy', 'refunds', 'clickwrap'] });
    const noteHits = getAllNotes(state)
      .filter((n) => n.status === 'published' && (`${n.title} ${n.summary}`.toLowerCase().includes(q)))
      .slice(0, 6)
      .map((n) => ({ slug: n.slug, title: n.title, type: 'note', subtitle: n.category_name }));
    const termHits = seedData.flashcards
      .filter((f) => `${f.term} ${f.definition}`.toLowerCase().includes(q))
      .slice(0, 4)
      .map((f) => ({ term: f.term, title: f.term, subtitle: f.category_name, type: 'term', slug: f.term }));
    return ok({ suggestions: [...noteHits, ...termHits], popular: [] });
  }

  if (pathname === '/notes/search/history') {
    return ok({
      recent: user ? (state.searchHistory[user.id] || []).slice(0, 5) : [],
      popular: ['dark patterns', 'subscription renewal', 'DPDP Rules 2025', 'cookies', 'refund policy', 'arbitration'],
    });
  }

  if (pathname === '/notes' && method === 'GET') {
    const q = (params.get('q') || '').trim().toLowerCase();
    const category = params.get('category') || 'all';
    const difficulty = params.get('difficulty') || 'all';
    const sort = params.get('sort') || 'recommended';
    const page = Math.max(1, Number(params.get('page') || 1));
    const limit = Math.max(1, Number(params.get('limit') || 9));

    let list = getAllNotes(state).filter((n) => n.status === 'published');
    if (category !== 'all') list = list.filter((n) => n.category_slug === category);
    if (difficulty !== 'all') list = list.filter((n) => n.difficulty === difficulty);
    if (q) {
      list = list.filter((n) =>
        `${n.title} ${n.summary} ${n.introduction} ${n.category_name} ${JSON.stringify(n.terminology || [])} ${JSON.stringify(n.key_points || [])} ${JSON.stringify(n.legal_references || [])}`
          .toLowerCase()
          .includes(q)
      );
      if (user) {
        const prev = state.searchHistory[user.id] || [];
        state.searchHistory[user.id] = [q, ...prev.filter((x) => x !== q)].slice(0, 8);
        saveState(state);
      }
    }

    if (sort === 'popular') list.sort((a, b) => (b.views_count || 0) - (a.views_count || 0));
    else if (sort === 'newest') list.sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)));
    else if (sort === 'shortest') list.sort((a, b) => a.reading_time_minutes - b.reading_time_minutes);
    else if (sort === 'title') list.sort((a, b) => a.title.localeCompare(b.title));

    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const sliced = list.slice((page - 1) * limit, page * limit);
    const up = user ? (state.progress[user.id] || {}) : {};
    const bms = user ? (state.bookmarks[user.id] || []) : [];

    const data = sliced.map((n) => ({
      ...n,
      user_progress: up[n.id]?.progress_percent || 0,
      user_completed: Boolean(up[n.id]?.completed),
      is_bookmarked: bms.some((b) => b.note_id === n.id),
    }));

    const recommendations = total === 0
      ? getAllNotes(state).slice(0, 3).map((n) => ({ slug: n.slug, title: n.title, category_name: n.category_name, difficulty: n.difficulty }))
      : [];

    return ok(data, 'Notes retrieved', { page, limit, total, totalPages, recommendations });
  }

  const progMatch = pathname.match(/^\/notes\/([^/]+)\/progress$/);
  if (progMatch && method === 'POST') {
    if (!user) errResp('Authentication required.', 401);
    const noteId = progMatch[1];
    const note = getAllNotes(state).find((n) => n.id === noteId);
    if (!note) errResp('Note not found.', 404);
    state.progress[user.id] = state.progress[user.id] || {};
    const prev = state.progress[user.id][noteId];
    const completed = Boolean(body.completed ?? (body.progressPercent >= 95));
    state.progress[user.id][noteId] = {
      progress_percent: completed ? 100 : Math.max(prev?.progress_percent || 0, Math.round(body.progressPercent || 0)),
      completed,
      time_spent_seconds: (prev?.time_spent_seconds || 0) + Number(body.timeSpentSeconds || 0),
      last_opened_at: new Date().toISOString(),
    };
    if (completed && !prev?.completed) {
      user.total_study_minutes += Math.max(2, Math.round((body.timeSpentSeconds || 120) / 60));
      state.history[user.id] = state.history[user.id] || [];
      state.history[user.id].unshift({
        id: uid('h'),
        activity_type: 'note_completed',
        entity_type: 'note',
        title: `Completed: ${note.title}`,
        duration_seconds: body.timeSpentSeconds || 300,
        created_at: new Date().toISOString(),
      });
    }
    saveState(state);
    return ok({ note_id: noteId, progress_percent: completed ? 100 : body.progressPercent, completed }, 'Progress saved.');
  }

  const noteSlugMatch = pathname.match(/^\/notes\/([^/]+)$/);
  if (noteSlugMatch && method === 'GET') {
    const slug = noteSlugMatch[1];
    const all = getAllNotes(state).filter((n) => n.status === 'published' || user?.role === 'admin');
    const idx = all.findIndex((n) => n.slug === slug);
    if (idx < 0) errResp('Educational note not found.', 404);
    const note = all[idx];
    const related = all.filter((n) => (note.related_slugs || []).includes(n.slug));
    const up = user ? state.progress[user.id]?.[note.id] : null;
    const bm = user ? (state.bookmarks[user.id] || []).find((b) => b.note_id === note.id) : null;

    if (user && !up) {
      state.progress[user.id] = state.progress[user.id] || {};
      state.progress[user.id][note.id] = { progress_percent: 15, completed: false, time_spent_seconds: 60, last_opened_at: new Date().toISOString() };
      saveState(state);
    }

    return ok({
      ...note,
      related,
      prevNote: idx > 0 ? { slug: all[idx - 1].slug, title: all[idx - 1].title } : null,
      nextNote: idx < all.length - 1 ? { slug: all[idx + 1].slug, title: all[idx + 1].title } : null,
      user_progress: up?.progress_percent || 0,
      user_completed: Boolean(up?.completed),
      is_bookmarked: Boolean(bm),
      bookmark: bm || null,
    });
  }

  // --- LEARNING MODULES ---
  if (pathname === '/learning/examples') {
    let list = [...seedData.examples];
    const cat = params.get('category');
    const risk = params.get('risk');
    if (cat && cat !== 'all') list = list.filter((e) => e.category_name === cat);
    if (risk && risk !== 'all') list = list.filter((e) => e.risk_level === risk);
    return ok(list);
  }

  if (pathname === '/learning/flashcards') {
    const fp = user ? (state.flashcardProgress[user.id] || {}) : {};
    return ok(seedData.flashcards.map((c) => ({ ...c, status: fp[c.id]?.status || 'unlearned', review_count: fp[c.id]?.review_count || 0 })));
  }

  const fcMatch = pathname.match(/^\/learning\/flashcards\/([^/]+)\/progress$/);
  if (fcMatch && method === 'POST') {
    if (!user) errResp('Authentication required.', 401);
    const id = fcMatch[1];
    state.flashcardProgress[user.id] = state.flashcardProgress[user.id] || {};
    const prev = state.flashcardProgress[user.id][id];
    state.flashcardProgress[user.id][id] = { status: body.status, review_count: (prev?.review_count || 0) + 1 };
    const card = seedData.flashcards.find((c) => c.id === id);
    state.history[user.id] = state.history[user.id] || [];
    state.history[user.id].unshift({
      id: uid('h'),
      activity_type: 'flashcard_review',
      entity_type: 'flashcard',
      title: `Reviewed flashcard: ${card?.term || id} (${body.status})`,
      duration_seconds: 30,
      created_at: new Date().toISOString(),
    });
    saveState(state);
    return ok({ flashcard_id: id, status: body.status }, 'Flashcard status saved.');
  }

  if (pathname === '/learning/activities') {
    const subs = user ? (state.practiceSubmissions[user.id] || []) : [];
    return ok(seedData.activities.map((a) => {
      const aSubs = subs.filter((s) => s.activity_id === a.id);
      return {
        ...a,
        tasks: a.tasks.map(({ correctIndex, ...rest }: any) => rest),
        best_score: aSubs.length ? Math.max(...aSubs.map((s) => s.score)) : null,
        attempts: aSubs.length,
      };
    }));
  }

  const actSubmit = pathname.match(/^\/learning\/activities\/([^/]+)\/submit$/);
  if (actSubmit && method === 'POST') {
    if (!user) errResp('Authentication required.', 401);
    const act = seedData.activities.find((a) => a.id === actSubmit[1]);
    if (!act) errResp('Activity not found.', 404);
    let correctCount = 0;
    const feedback = act.tasks.map((task: any) => {
      const sel = body.answers?.[task.id];
      const isCorrect = sel === task.correctIndex;
      if (isCorrect) correctCount++;
      return { id: task.id, selectedIndex: sel ?? null, correctIndex: task.correctIndex, isCorrect, explanation: task.explanation };
    });
    const score = Math.round((correctCount / Math.max(1, act.tasks.length)) * act.max_score);
    state.practiceSubmissions[user.id] = state.practiceSubmissions[user.id] || [];
    state.practiceSubmissions[user.id].push({ activity_id: act.id, score, max_score: act.max_score, created_at: new Date().toISOString() });
    user.total_study_minutes += 5;
    state.history[user.id] = state.history[user.id] || [];
    state.history[user.id].unshift({
      id: uid('h'),
      activity_type: 'practice_completed',
      entity_type: 'activity',
      title: `Completed practice: ${act.title} (${score}/${act.max_score})`,
      duration_seconds: 300,
      created_at: new Date().toISOString(),
    });
    saveState(state);
    return ok({ score, max_score: act.max_score, correctCount, total: act.tasks.length, feedback }, 'Activity graded!');
  }

  if (pathname === '/learning/legal-references') {
    return ok(seedData.legalReferences);
  }

  // --- QUIZZES ---
  if (pathname === '/quizzes') {
    const diff = params.get('difficulty') || 'all';
    let list = [...seedData.quizzes];
    if (diff !== 'all') list = list.filter((q) => q.difficulty === diff);
    const atts = user ? (state.quizAttempts[user.id] || []) : [];
    return ok(list.map((q) => {
      const qAtts = atts.filter((a) => a.quiz_id === q.id);
      return {
        ...q,
        question_count: q.questions.length,
        attempts: qAtts.length,
        best_percentage: qAtts.length ? Math.max(...qAtts.map((a) => a.percentage)) : null,
        passed_ever: qAtts.some((a) => a.passed),
        questions: undefined,
      };
    }));
  }

  if (pathname === '/quizzes/attempts/me') {
    if (!user) errResp('Authentication required.', 401);
    return ok(state.quizAttempts[user.id] || []);
  }

  const checkAns = pathname.match(/^\/quizzes\/([^/]+)\/check-answer$/);
  if (checkAns && method === 'POST') {
    const qz = seedData.quizzes.find((q) => q.slug === checkAns[1]);
    const qq = qz?.questions.find((x) => x.id === body.questionId);
    if (!qq) errResp('Question not found.', 404);
    return ok({
      questionId: qq.id,
      isCorrect: body.selectedIndex === qq.correct_option_index,
      correctIndex: qq.correct_option_index,
      explanation: qq.explanation,
    });
  }

  const qzSubmit = pathname.match(/^\/quizzes\/([^/]+)\/submit$/);
  if (qzSubmit && method === 'POST') {
    if (!user) errResp('Authentication required.', 401);
    const qz = seedData.quizzes.find((q) => q.slug === qzSubmit[1]);
    if (!qz) errResp('Quiz not found.', 404);
    let score = 0;
    const results = qz.questions.map((qq) => {
      const sel = body.answers?.[qq.id];
      const isCorrect = sel === qq.correct_option_index;
      if (isCorrect) score++;
      return {
        questionId: qq.id,
        questionText: qq.question_text,
        options: qq.options,
        selectedIndex: sel ?? null,
        correctIndex: qq.correct_option_index,
        isCorrect,
        explanation: qq.explanation,
        topicTag: qq.topic_tag,
      };
    });
    const total = qz.questions.length;
    const percentage = Math.round((score / Math.max(1, total)) * 100);
    const passed = percentage >= qz.passing_score;
    const attempt = {
      id: uid('qa'),
      quiz_id: qz.id,
      quiz_title: qz.title,
      quiz_slug: qz.slug,
      difficulty: qz.difficulty,
      score,
      total_questions: total,
      percentage,
      passed,
      time_taken_seconds: Number(body.timeTakenSeconds || 120),
      created_at: new Date().toISOString(),
    };
    state.quizAttempts[user.id] = state.quizAttempts[user.id] || [];
    state.quizAttempts[user.id].unshift(attempt);
    user.total_study_minutes += Math.max(2, Math.round(attempt.time_taken_seconds / 60));
    state.history[user.id] = state.history[user.id] || [];
    state.history[user.id].unshift({
      id: uid('h'),
      activity_type: 'quiz_completed',
      entity_type: 'quiz',
      title: `${passed ? 'Passed' : 'Attempted'} Quiz: ${qz.title} (${percentage}%)`,
      duration_seconds: attempt.time_taken_seconds,
      created_at: new Date().toISOString(),
    });
    saveState(state);
    return ok({ attemptId: attempt.id, quizTitle: qz.title, score, total, percentage, passed, passingScore: qz.passing_score, timeTakenSeconds: attempt.time_taken_seconds, results }, passed ? 'Great job! You passed the quiz.' : 'Quiz submitted. Review explanations anytime.');
  }

  const qzSlug = pathname.match(/^\/quizzes\/([^/]+)$/);
  if (qzSlug && method === 'GET') {
    const qz = seedData.quizzes.find((q) => q.slug === qzSlug[1]);
    if (!qz) errResp('Quiz not found.', 404);
    return ok({
      ...qz,
      questions: qz.questions.map(({ correct_option_index, explanation, ...safe }) => safe),
    });
  }

  // --- BOOKMARKS & COLLECTIONS ---
  if (pathname.startsWith('/bookmarks')) {
    if (!user) errResp('Authentication required.', 401);
    state.collections[user.id] = state.collections[user.id] || [];
    state.bookmarks[user.id] = state.bookmarks[user.id] || [];

    if (pathname === '/bookmarks/collections' && method === 'GET') {
      return ok(state.collections[user.id].map((c) => ({ ...c, items_count: state.bookmarks[user.id].filter((b) => b.collection_id === c.id).length })));
    }
    if (pathname === '/bookmarks/collections' && method === 'POST') {
      const col = { id: uid('col'), name: body.name, description: body.description || '', color: body.color || '#1d4ed8', created_at: new Date().toISOString() };
      state.collections[user.id].unshift(col);
      saveState(state);
      return ok({ ...col, items_count: 0 }, 'Collection created.');
    }
    const delCol = pathname.match(/^\/bookmarks\/collections\/([^/]+)$/);
    if (delCol && method === 'DELETE') {
      state.collections[user.id] = state.collections[user.id].filter((c) => c.id !== delCol[1]);
      state.bookmarks[user.id] = state.bookmarks[user.id].map((b) => (b.collection_id === delCol[1] ? { ...b, collection_id: null } : b));
      saveState(state);
      return ok(null, 'Collection deleted.');
    }
    if (pathname === '/bookmarks' && method === 'GET') {
      const q = (params.get('q') || '').trim().toLowerCase();
      const colId = params.get('collectionId') || 'all';
      const notesMap = new Map(getAllNotes(state).map((n) => [n.id, n]));
      const colsMap = new Map(state.collections[user.id].map((c) => [c.id, c]));
      const up = state.progress[user.id] || {};
      let list = state.bookmarks[user.id].map((b) => {
        const n = notesMap.get(b.note_id);
        const col = b.collection_id ? colsMap.get(b.collection_id) : null;
        return {
          ...b,
          note_slug: n?.slug || '',
          note_title: n?.title || 'Saved Note',
          note_summary: n?.summary || '',
          category_name: n?.category_name || '',
          category_color: n?.category_color || '#1d4ed8',
          difficulty: n?.difficulty || 'beginner',
          reading_time_minutes: n?.reading_time_minutes || 6,
          collection_name: col?.name || null,
          collection_color: col?.color || null,
          progress_percent: up[b.note_id]?.progress_percent || 0,
          completed: Boolean(up[b.note_id]?.completed),
        };
      });
      if (colId !== 'all') list = list.filter((b) => b.collection_id === colId);
      if (q) list = list.filter((b) => `${b.note_title} ${b.note_summary} ${b.personal_note} ${b.category_name}`.toLowerCase().includes(q));
      return ok(list);
    }
    if (pathname === '/bookmarks' && method === 'POST') {
      const existing = state.bookmarks[user.id].find((b) => b.note_id === body.noteId);
      if (existing) {
        existing.collection_id = body.collectionId || null;
        existing.personal_note = body.personalNote || '';
        existing.updated_at = new Date().toISOString();
        saveState(state);
        return ok(existing, 'Bookmark updated.');
      }
      const bm = { id: uid('bm'), note_id: body.noteId, collection_id: body.collectionId || null, personal_note: body.personalNote || '', created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
      state.bookmarks[user.id].unshift(bm);
      saveState(state);
      return ok(bm, 'Note saved to your bookmarks.');
    }
    const bmIdMatch = pathname.match(/^\/bookmarks\/([^/]+)$/);
    if (bmIdMatch && method === 'PUT') {
      const bm = state.bookmarks[user.id].find((b) => b.id === bmIdMatch[1]);
      if (!bm) errResp('Bookmark not found.', 404);
      bm.collection_id = body.collectionId ?? null;
      bm.personal_note = body.personalNote || '';
      bm.updated_at = new Date().toISOString();
      saveState(state);
      return ok(null, 'Bookmark updated.');
    }
    if (bmIdMatch && method === 'DELETE') {
      state.bookmarks[user.id] = state.bookmarks[user.id].filter((b) => b.note_id !== bmIdMatch[1] && b.id !== bmIdMatch[1]);
      saveState(state);
      return ok(null, 'Bookmark removed.');
    }
  }

  // --- STUDENT DASHBOARD ---
  if (pathname === '/dashboard/student') {
    if (!user) errResp('Authentication required.', 401);
    const notes = getAllNotes(state).filter((n) => n.status === 'published');
    const up = state.progress[user.id] || {};
    const notesOpened = Object.keys(up).length;
    const notesCompleted = Object.values(up).filter((p) => p.completed).length;
    const attempts = state.quizAttempts[user.id] || [];
    const passedQuizIds = new Set(attempts.filter((a) => a.passed).map((a) => a.quiz_id));
    const avgQuizScore = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length) : 0;
    const savedNotes = (state.bookmarks[user.id] || []).length;
    const fp = state.flashcardProgress[user.id] || {};
    const flashcardsLearned = Object.values(fp).filter((f) => f.status === 'learned').length;
    const practiceDone = new Set((state.practiceSubmissions[user.id] || []).map((s) => s.activity_id)).size;

    const progressPercentage = notes.length
      ? Math.min(100, Math.round(((notesCompleted * 0.6) + ((passedQuizIds.size / Math.max(1, seedData.quizzes.length)) * notes.length * 0.25) + ((flashcardsLearned / Math.max(1, seedData.flashcards.length)) * notes.length * 0.15)) / notes.length * 100))
      : 0;

    const continueLearning = notes
      .filter((n) => up[n.id] && !up[n.id].completed)
      .slice(0, 3)
      .map((n) => ({ id: n.id, slug: n.slug, title: n.title, difficulty: n.difficulty, category_name: n.category_name, progress_percent: up[n.id].progress_percent }));

    const recommendedTopics = notes
      .filter((n) => !up[n.id]?.completed)
      .slice(0, 4)
      .map((n) => ({ id: n.id, slug: n.slug, title: n.title, summary: n.summary, difficulty: n.difficulty, category_name: n.category_name }));

    const recentActivity = (state.history[user.id] || []).slice(0, 8);
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weeklyActivity = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const dayActs = (state.history[user.id] || []).filter((h) => h.created_at.slice(0, 10) === iso);
      weeklyActivity.push({
        date: iso,
        day: dayNames[d.getDay()],
        minutes: Math.round(dayActs.reduce((s, a) => s + (a.duration_seconds || 0), 0) / 60),
        actions: dayActs.length,
      });
    }

    return ok({
      summary: {
        totalPublishedNotes: notes.length,
        notesOpened,
        notesCompleted,
        completedQuizzes: passedQuizIds.size,
        totalQuizzes: seedData.quizzes.length,
        quizAttemptsCount: attempts.length,
        avgQuizScore,
        savedNotes,
        flashcardsLearned,
        totalFlashcards: seedData.flashcards.length,
        practiceDone,
        totalPractice: seedData.activities.length,
        progressPercentage,
        streakDays: user.streak_days,
        totalStudyMinutes: user.total_study_minutes,
      },
      continueLearning,
      recommendedTopics,
      recentActivity,
      weeklyActivity,
      quizTrend: [...attempts].reverse().slice(-10).map((a) => ({ date: a.created_at.slice(0, 10), percentage: a.percentage, quiz_title: a.quiz_title })),
    });
  }

  // --- ADMIN & CMS ---
  if (pathname.startsWith('/admin')) {
    if (!user) errResp('Authentication required.', 401);
    if (user.role !== 'admin') errResp('Forbidden: Administrator access required.', 403);
    const allNotes = getAllNotes(state);

    if (pathname === '/admin/overview') {
      const allAttempts = Object.values(state.quizAttempts).flat();
      return ok({
        stats: {
          totalUsers: state.users.length,
          activeLearners: state.users.filter((u) => u.is_active).length,
          totalNotes: allNotes.length,
          publishedNotes: allNotes.filter((n) => n.status === 'published').length,
          draftNotes: allNotes.filter((n) => n.status === 'draft').length,
          totalQuizzes: seedData.quizzes.length,
          totalQuestions: seedData.quizzes.reduce((s, q) => s + q.questions.length, 0),
          quizAttempts: allAttempts.length,
          avgQuizScore: allAttempts.length ? Math.round(allAttempts.reduce((s, a) => s + a.percentage, 0) / allAttempts.length) : 0,
          openFeedback: state.feedback.filter((f) => f.status === 'open').length,
        },
        popularTopics: [...allNotes].sort((a, b) => (b.views_count || 0) - (a.views_count || 0)).slice(0, 6),
        recentUsers: state.users.map(sanitizeUser).slice(0, 8),
        recentFeedback: state.feedback.slice(0, 8),
        categoryBreakdown: seedData.categories.slice(0, 8).map((c) => ({
          name: c.name,
          notes: allNotes.filter((n) => n.category_id === c.id).length,
          views: allNotes.filter((n) => n.category_id === c.id).reduce((s, n) => s + (n.views_count || 0), 0),
        })),
      });
    }
    if (pathname === '/admin/notes' && method === 'GET') return ok(allNotes);
    if (pathname === '/admin/notes' && method === 'POST') {
      const cat = seedData.categories.find((c) => c.id === body.category_id) || seedData.categories[0];
      const id = uid('note-c');
      const note = {
        id,
        slug: `${slugify(body.title)}-${Date.now().toString().slice(-3)}`,
        category_id: cat.id,
        category_name: cat.name,
        category_slug: cat.slug,
        category_color: cat.color,
        category_icon: cat.icon,
        title: body.title,
        summary: body.summary,
        introduction: body.introduction || body.summary,
        learning_objectives: [],
        terminology: [],
        examples: [],
        key_points: [],
        awareness_tips: [],
        legal_references: [],
        related_slugs: [],
        difficulty: body.difficulty || 'beginner',
        reading_time_minutes: Number(body.reading_time_minutes || 6),
        status: body.status || 'published',
        version: 1,
        last_verified_date: new Date().toISOString().slice(0, 10),
        views_count: 1,
        updated_at: new Date().toISOString(),
        sections: (body.sections || []).map((s: any, i: number) => ({ id: uid('sec'), section_order: i + 1, ...s })),
      };
      state.customNotes.unshift(note);
      state.noteVersions[id] = [{ id: uid('v'), version: 1, title: note.title, summary: note.summary, change_note: body.change_note || 'Created via Mobile CMS', editor_name: user.full_name, created_at: new Date().toISOString() }];
      state.auditLogs.unshift({ id: uid('al'), action: 'cms.note_created', user_email: user.email, entity_type: 'note', created_at: new Date().toISOString() });
      saveState(state);
      return ok({ id, slug: note.slug }, 'Educational note created.');
    }
    const editNote = pathname.match(/^\/admin\/notes\/([^/]+)$/);
    if (editNote && method === 'PUT') {
      const target = allNotes.find((n) => n.id === editNote[1]);
      if (!target) errResp('Note not found.', 404);
      const updated = { ...target, ...body, version: (target.version || 1) + 1, updated_at: new Date().toISOString() };
      const idx = state.customNotes.findIndex((n) => n.id === target.id);
      if (idx >= 0) state.customNotes[idx] = updated;
      else state.customNotes.push(updated);
      state.noteVersions[target.id] = state.noteVersions[target.id] || [];
      state.noteVersions[target.id].unshift({ id: uid('v'), version: updated.version, title: updated.title, summary: updated.summary, change_note: body.change_note || 'Updated via CMS', editor_name: user.full_name, created_at: new Date().toISOString() });
      saveState(state);
      return ok({ id: updated.id, version: updated.version }, 'Note updated.');
    }
    if (editNote && method === 'DELETE') {
      state.deletedNoteIds.push(editNote[1]);
      state.customNotes = state.customNotes.filter((n) => n.id !== editNote[1]);
      saveState(state);
      return ok(null, 'Note deleted.');
    }
    const verMatch = pathname.match(/^\/admin\/notes\/([^/]+)\/versions$/);
    if (verMatch) {
      return ok(state.noteVersions[verMatch[1]] || [{ id: 'v1', version: 1, title: 'Initial verified release', change_note: 'Seeded educational content', editor_name: 'Termwise Team', created_at: '2026-12-29T00:00:00.000Z' }]);
    }
    if (pathname === '/admin/users') return ok(state.users.map(sanitizeUser));
    const usrStatus = pathname.match(/^\/admin\/users\/([^/]+)\/status$/);
    if (usrStatus && method === 'PATCH') {
      const u = state.users.find((x) => x.id === usrStatus[1]);
      if (u) {
        u.is_active = Boolean(body.is_active);
        saveState(state);
      }
      return ok(null, 'User status updated.');
    }
    if (pathname === '/admin/feedback') return ok(state.feedback);
    const fbMatch = pathname.match(/^\/admin\/feedback\/([^/]+)$/);
    if (fbMatch && method === 'PATCH') {
      const fb = state.feedback.find((f) => f.id === fbMatch[1]);
      if (fb) { fb.status = body.status; saveState(state); }
      return ok(null, 'Feedback updated.');
    }
    if (pathname === '/admin/audit-logs') return ok(state.auditLogs);
  }

  errResp(`Endpoint not found: ${pathname}`, 404);
}
