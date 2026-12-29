import React, { useEffect, useState } from 'react';
import {
  ShieldCheck, Users, BookOpen, HelpCircle, MessageSquare, Plus, Edit3,
  Trash2, Activity, History,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { apiFetch } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { Button, Card, Badge, Input, Textarea, Select, Modal, Skeleton } from '../components/ui';
import { formatDate } from '../lib/utils';

type Tab = 'overview' | 'cms' | 'users' | 'feedback' | 'audit';

export function AdminDashboardPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<Tab>('overview');
  const [overview, setOverview] = useState<any>(null);
  const [notes, setNotes] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userSearch, setUserSearch] = useState('');

  // CMS Modal
  const [noteModal, setNoteModal] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    category_id: '',
    summary: '',
    introduction: '',
    difficulty: 'beginner',
    reading_time_minutes: 7,
    status: 'published',
    section_heading: '1. Core Explanation',
    section_content: '',
    change_note: 'Published via Admin CMS',
  });

  const [versionsModal, setVersionsModal] = useState<any[] | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ov, n, c, u, fb, lg] = await Promise.all([
        apiFetch('/admin/overview'),
        apiFetch('/admin/notes'),
        apiFetch('/notes/categories'),
        apiFetch('/admin/users'),
        apiFetch('/admin/feedback'),
        apiFetch('/admin/audit-logs'),
      ]);
      setOverview(ov.data);
      setNotes(n.data || []);
      setCategories(c.data || []);
      setUsers(u.data || []);
      setFeedback(fb.data || []);
      setLogs(lg.data || []);
    } catch (err: any) {
      showToast(err.message || 'Unable to load admin data.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  const openNewNote = () => {
    setEditingNoteId(null);
    setForm({
      title: '',
      category_id: categories[0]?.id || '',
      summary: '',
      introduction: '',
      difficulty: 'beginner',
      reading_time_minutes: 7,
      status: 'draft',
      section_heading: '1. Key Principles',
      section_content: '',
      change_note: 'Initial draft',
    });
    setNoteModal(true);
  };

  const openEditNote = (n: any) => {
    setEditingNoteId(n.id);
    setForm({
      title: n.title,
      category_id: n.category_id,
      summary: n.summary,
      introduction: n.summary,
      difficulty: n.difficulty,
      reading_time_minutes: n.reading_time_minutes,
      status: n.status,
      section_heading: 'Updated Section',
      section_content: '',
      change_note: 'Edited via CMS',
    });
    setNoteModal(true);
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = {
        title: form.title,
        category_id: form.category_id,
        summary: form.summary,
        introduction: form.introduction || form.summary,
        difficulty: form.difficulty,
        reading_time_minutes: Number(form.reading_time_minutes),
        status: form.status,
        change_note: form.change_note,
      };
      if (form.section_content.trim()) {
        payload.sections = [{ heading: form.section_heading, content: form.section_content }];
      }
      if (editingNoteId) {
        await apiFetch(`/admin/notes/${editingNoteId}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Note updated & version recorded!', 'success');
      } else {
        await apiFetch('/admin/notes', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Educational note created!', 'success');
      }
      setNoteModal(false);
      loadAll();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteNote = async (id: string) => {
    if (!window.confirm('Delete this educational note permanently?')) return;
    try {
      await apiFetch(`/admin/notes/${id}`, { method: 'DELETE' });
      showToast('Note deleted.', 'info');
      loadAll();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleViewVersions = async (id: string) => {
    try {
      const res = await apiFetch(`/admin/notes/${id}/versions`);
      setVersionsModal(res.data || []);
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleUser = async (user: any) => {
    try {
      await apiFetch(`/admin/users/${user.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !user.is_active }),
      });
      showToast('User status updated.', 'success');
      loadAll();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleUpdateFeedback = async (id: string, status: string) => {
    try {
      await apiFetch(`/admin/feedback/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      showToast('Feedback updated.', 'success');
      loadAll();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  if (loading || !overview) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const filteredUsers = users.filter((u) =>
    `${u.full_name} ${u.email}`.toLowerCase().includes(userSearch.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Badge variant="navy" className="mb-2"><ShieldCheck className="h-3 w-3" /> Administrator Portal</Badge>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">Admin Dashboard & CMS</h1>
          <p className="mt-1 text-sm text-slate-600">Server-side role-protected analytics, content lifecycle management, and user oversight.</p>
        </div>
        <Button onClick={openNewNote}><Plus className="h-4 w-4" /> Create Note</Button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'overview', label: 'Analytics Overview', icon: Activity },
          { id: 'cms', label: `Content CMS (${notes.length})`, icon: BookOpen },
          { id: 'users', label: `Users (${users.length})`, icon: Users },
          { id: 'feedback', label: `Feedback (${overview.stats.openFeedback} open)`, icon: MessageSquare },
          { id: 'audit', label: 'Audit Logs', icon: History },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as Tab)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                tab === t.id ? 'bg-navy-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Overview Tab */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Users', value: overview.stats.totalUsers, icon: Users },
              { label: 'Active Learners (30d)', value: overview.stats.activeLearners, icon: Activity },
              { label: 'Educational Notes', value: overview.stats.publishedNotes, icon: BookOpen },
              { label: 'Quiz Questions', value: overview.stats.totalQuestions, icon: HelpCircle },
              { label: 'Quiz Avg Score', value: `${overview.stats.avgQuizScore}%`, icon: ShieldCheck },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <Card key={s.label} className="p-4">
                  <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1.5">
                    <span>{s.label}</span>
                    <Icon className="h-4 w-4 text-royal-600" />
                  </div>
                  <p className="text-2xl font-bold text-navy-900">{s.value}</p>
                </Card>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-7 p-5">
              <h2 className="text-base font-bold text-navy-900 mb-3">Views by Category</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={overview.categoryBreakdown} layout="vertical" margin={{ left: 10, right: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="views" fill="#1d4ed8" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="lg:col-span-5 p-5">
              <h2 className="text-base font-bold text-navy-900 mb-3">Most Popular Topics</h2>
              <ul className="space-y-2.5 text-sm">
                {overview.popularTopics.map((tp: any) => (
                  <li key={tp.title} className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 last:border-0">
                    <div className="min-w-0">
                      <p className="font-medium text-navy-900 truncate">{tp.title}</p>
                      <p className="text-xs text-slate-500">{tp.category_name}</p>
                    </div>
                    <Badge variant="blue">{tp.views_count} views</Badge>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      )}

      {/* CMS Tab */}
      {tab === 'cms' && (
        <Card className="p-5 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2.5 pr-4">Title</th>
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4">Ver</th>
                <th className="py-2.5 pr-4">Views</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {notes.map((n) => (
                <tr key={n.id}>
                  <td className="py-3 pr-4 font-medium text-navy-900 max-w-xs truncate">{n.title}</td>
                  <td className="py-3 pr-4 text-xs text-slate-600">{n.category_name}</td>
                  <td className="py-3 pr-4">
                    <Badge variant={n.status === 'published' ? 'green' : n.status === 'draft' ? 'amber' : 'default'} className="capitalize">
                      {n.status}
                    </Badge>
                  </td>
                  <td className="py-3 pr-4 text-xs">v{n.version}</td>
                  <td className="py-3 pr-4 text-xs text-slate-600">{n.views_count}</td>
                  <td className="py-3 text-right space-x-1 whitespace-nowrap">
                    <Button variant="ghost" size="sm" onClick={() => handleViewVersions(n.id)}>History</Button>
                    <Button variant="ghost" size="sm" onClick={() => openEditNote(n)}><Edit3 className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDeleteNote(n.id)} className="text-red-600 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Users Tab */}
      {tab === 'users' && (
        <Card className="p-5 space-y-4">
          <Input value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Filter users by name or email..." className="max-w-sm" />
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4">User</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 pr-4">Study Time</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-navy-900">{u.full_name || '—'}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-3 pr-4"><Badge variant={u.role === 'admin' ? 'navy' : 'blue'} className="capitalize">{u.role}</Badge></td>
                    <td className="py-3 pr-4 text-xs text-slate-600">{u.total_study_minutes || 0} min</td>
                    <td className="py-3 pr-4"><Badge variant={u.is_active ? 'green' : 'red'}>{u.is_active ? 'Active' : 'Suspended'}</Badge></td>
                    <td className="py-3 text-right">
                      <Button variant="outline" size="sm" onClick={() => handleToggleUser(u)}>
                        {u.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Feedback Tab */}
      {tab === 'feedback' && (
        <div className="space-y-3">
          {feedback.map((f) => (
            <Card key={f.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <Badge variant={f.status === 'resolved' ? 'green' : f.status === 'reviewed' ? 'blue' : 'amber'} className="capitalize">{f.status}</Badge>
                  <span className="text-xs text-slate-500">{f.category} • {formatDate(f.created_at)}</span>
                </div>
                <h3 className="text-base font-bold text-navy-900">{f.subject}</h3>
                <p className="text-sm text-slate-600 mt-1">{f.message}</p>
                <p className="text-xs text-slate-400 mt-2">From: {f.name} ({f.email})</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <Select value={f.status} onChange={(e) => handleUpdateFeedback(f.id, e.target.value)} className="w-32 text-xs">
                  <option value="open">Open</option>
                  <option value="reviewed">Reviewed</option>
                  <option value="resolved">Resolved</option>
                </Select>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Audit Logs Tab */}
      {tab === 'audit' && (
        <Card className="p-5 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-slate-200 uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">Timestamp</th>
                <th className="py-2 pr-4">Action</th>
                <th className="py-2 pr-4">User</th>
                <th className="py-2">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 pr-4 text-slate-500 whitespace-nowrap">{formatDate(l.created_at)}</td>
                  <td className="py-2.5 pr-4 font-mono text-navy-900">{l.action}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{l.user_email || 'anonymous'}</td>
                  <td className="py-2.5 text-slate-500">{l.entity_type}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* CMS Create/Edit Modal */}
      <Modal
        open={noteModal}
        onClose={() => setNoteModal(false)}
        title={editingNoteId ? 'Edit Educational Note' : 'Create New Educational Note'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveNote} className="space-y-3.5">
          <div>
            <label className="text-xs font-semibold text-slate-700">Title</label>
            <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Clear educational title" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">Category</label>
              <Select required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Difficulty</label>
              <Select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </Select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Status</label>
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </Select>
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Summary</label>
            <Textarea required rows={2} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Introduction</label>
            <Textarea required rows={3} value={form.introduction} onChange={(e) => setForm({ ...form, introduction: e.target.value })} />
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
            <label className="text-xs font-semibold text-slate-700">Content Section (Optional on Edit)</label>
            <Input value={form.section_heading} onChange={(e) => setForm({ ...form, section_heading: e.target.value })} placeholder="Section heading" />
            <Textarea rows={3} value={form.section_content} onChange={(e) => setForm({ ...form, section_content: e.target.value })} placeholder="Plain-language explanation..." />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setNoteModal(false)}>Cancel</Button>
            <Button type="submit">{editingNoteId ? 'Save New Version' : 'Create Note'}</Button>
          </div>
        </form>
      </Modal>

      {/* Version History Modal */}
      <Modal open={Boolean(versionsModal)} onClose={() => setVersionsModal(null)} title="Note Version History">
        <div className="space-y-2.5">
          {versionsModal?.map((v) => (
            <div key={v.id} className="rounded-lg border border-slate-200 p-3 text-xs">
              <div className="flex justify-between font-semibold text-navy-900">
                <span>Version {v.version}</span>
                <span className="text-slate-400">{formatDate(v.created_at)}</span>
              </div>
              <p className="text-slate-700 mt-1">{v.title}</p>
              <p className="text-slate-500 mt-0.5">{v.change_note} • by {v.editor_name || 'Admin'}</p>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
