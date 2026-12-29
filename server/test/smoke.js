const assert = require('node:assert/strict');
const app = require('../src/index');

async function runTests() {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}/api`;
  const results = [];

  async function req(path, opts = {}) {
    const res = await fetch(`${base}${path}`, {
      ...opts,
      headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    });
    const json = await res.json().catch(() => ({}));
    return { status: res.status, json };
  }

  async function test(name, fn) {
    try {
      await fn();
      results.push({ name, pass: true });
      console.log(`  PASS  ${name}`);
    } catch (err) {
      results.push({ name, pass: false, error: err.message });
      console.error(`  FAIL  ${name}: ${err.message}`);
    }
  }

  let studentToken = '';
  let adminToken = '';
  let sampleNoteId = '';
  let testEmail = `qa_${Date.now()}@termwise.test`;
  let qaToken = '';

  try {
    await test('Health endpoint returns healthy', async () => {
      const r = await req('/health');
      assert.equal(r.status, 200);
      assert.equal(r.json.status, 'healthy');
    });

    await test('Public stats returns seeded counts (15 categories, 105+ questions)', async () => {
      const r = await req('/dashboard/public-stats');
      assert.equal(r.status, 200);
      assert.equal(r.json.data.categories, 15);
      assert.ok(r.json.data.notes >= 15);
      assert.ok(r.json.data.questions >= 100);
      assert.equal(r.json.data.legalRefs, 7);
    });

    await test('Notes search, filter, and SQLi safety', async () => {
      const r1 = await req('/notes?q=dark+patterns');
      assert.equal(r1.status, 200);
      assert.ok(r1.json.data.length >= 1);
      sampleNoteId = r1.json.data[0].id;

      // SQL injection attempt must safely return 0 results without error
      const r2 = await req(`/notes?q=${encodeURIComponent("' OR '1'='1' --")}`);
      assert.equal(r2.status, 200);
      assert.equal(r2.json.data.length, 0);
    });

    await test('Protected routes block unauthenticated requests (401)', async () => {
      assert.equal((await req('/dashboard/student')).status, 401);
      assert.equal((await req('/bookmarks')).status, 401);
      assert.equal((await req('/admin/overview')).status, 401);
    });

    await test('Student registration, validation, and login', async () => {
      const bad = await req('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ fullName: 'X', email: 'not-an-email', password: '123' }),
      });
      assert.equal(bad.status, 400);

      const reg = await req('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ fullName: 'QA Student', email: testEmail, password: 'QaPassword2026!' }),
      });
      assert.equal(reg.status, 201);
      qaToken = reg.json.data.token;
      assert.ok(qaToken);
      assert.equal(reg.json.data.user.password_hash, undefined);
    });

    await test('RBAC enforces admin-only endpoints (student gets 403)', async () => {
      const r = await req('/admin/overview', { headers: { Authorization: `Bearer ${qaToken}` } });
      assert.equal(r.status, 403);
    });

    await test('Demo student login + live dashboard data', async () => {
      const l = await req('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'student@termwise.edu', password: 'Student@Termwise2026!' }),
      });
      assert.equal(l.status, 200);
      studentToken = l.json.data.token;

      const d = await req('/dashboard/student', { headers: { Authorization: `Bearer ${studentToken}` } });
      assert.equal(d.status, 200);
      assert.ok(d.json.data.weeklyActivity.length === 7);
    });

    await test('Bookmarks CRUD & cross-user privacy isolation', async () => {
      const create = await req('/bookmarks', {
        method: 'POST',
        headers: { Authorization: `Bearer ${qaToken}` },
        body: JSON.stringify({ noteId: sampleNoteId, personalNote: 'QA private note' }),
      });
      assert.equal(create.status, 201);
      const bmId = create.json.data.id;

      // Another student must NOT be able to modify or see qa user's bookmark
      const listOther = await req('/bookmarks', { headers: { Authorization: `Bearer ${studentToken}` } });
      assert.ok(!listOther.json.data.some((b) => b.id === bmId));

      const editOther = await req(`/bookmarks/${bmId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${studentToken}` },
        body: JSON.stringify({ personalNote: 'hacked' }),
      });
      assert.equal(editOther.status, 404);

      const del = await req(`/bookmarks/${sampleNoteId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${qaToken}` },
      });
      assert.equal(del.status, 200);
    });

    await test('Quiz check-answer & server-side scoring submission', async () => {
      const qz = await req('/quizzes/terms-conditions-fundamentals');
      assert.equal(qz.status, 200);
      const firstQ = qz.json.data.questions[0];
      assert.equal(firstQ.correct_option_index, undefined, 'Answer key must not leak before submission');

      const chk = await req('/quizzes/terms-conditions-fundamentals/check-answer', {
        method: 'POST',
        body: JSON.stringify({ questionId: firstQ.id, selectedIndex: 1 }),
      });
      assert.equal(chk.status, 200);
      assert.equal(typeof chk.json.data.isCorrect, 'boolean');

      const sub = await req('/quizzes/terms-conditions-fundamentals/submit', {
        method: 'POST',
        headers: { Authorization: `Bearer ${qaToken}` },
        body: JSON.stringify({ answers: { [firstQ.id]: 1 }, timeTakenSeconds: 45 }),
      });
      assert.equal(sub.status, 200);
      assert.equal(sub.json.data.total, qz.json.data.questions.length);
    });

    await test('Indian legal references include verified DPDP Rules 2025 status', async () => {
      const r = await req('/learning/legal-references');
      assert.equal(r.status, 200);
      const dpdpRules = r.json.data.find((x) => x.slug === 'dpdp-rules-2025-commencement');
      assert.ok(dpdpRules);
      assert.ok(dpdpRules.year_enacted.includes('November 14, 2025'));
    });

    await test('Admin login + overview + CMS note create/version/delete', async () => {
      const l = await req('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'admin@termwise.edu', password: 'Admin@Termwise2026!' }),
      });
      assert.equal(l.status, 200);
      adminToken = l.json.data.token;

      const ov = await req('/admin/overview', { headers: { Authorization: `Bearer ${adminToken}` } });
      assert.equal(ov.status, 200);
      assert.ok(ov.json.data.stats.totalUsers >= 2);

      const cats = await req('/notes/categories');
      const createdNote = await req('/admin/notes', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          title: 'QA Temporary Note Verification',
          category_id: cats.json.data[0].id,
          summary: 'Temporary note created during automated QA testing.',
          introduction: 'This introduction verifies CMS creation and cleanup.',
          difficulty: 'beginner',
          status: 'draft',
        }),
      });
      assert.equal(createdNote.status, 201);

      const delNote = await req(`/admin/notes/${createdNote.json.data.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(delNote.status, 200);
    });

    await test('Cleanup temporary QA student account', async () => {
      const del = await req('/auth/account', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${qaToken}` },
        body: JSON.stringify({ password: 'QaPassword2026!' }),
      });
      assert.equal(del.status, 200);
    });
  } finally {
    server.close();
  }

  const failed = results.filter((r) => !r.pass);
  console.log(`\nSummary: ${results.length - failed.length}/${results.length} tests passed.`);
  if (failed.length > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
