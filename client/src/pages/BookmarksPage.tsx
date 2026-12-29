import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, FolderPlus, Trash2, Search, Edit3, ArrowRight, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { Button, Card, Badge, Input, Textarea, Select, Modal, EmptyState, Skeleton } from '../components/ui';

export function BookmarksPage() {
  const { showToast } = useToast();
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [collections, setCollections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [selectedCol, setSelectedCol] = useState('all');

  const [newColOpen, setNewColOpen] = useState(false);
  const [colName, setColName] = useState('');
  const [colDesc, setColDesc] = useState('');

  const [editing, setEditing] = useState<any>(null);
  const [editNote, setEditNote] = useState('');
  const [editCol, setEditCol] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (q.trim()) qs.set('q', q.trim());
      if (selectedCol !== 'all') qs.set('collectionId', selectedCol);
      const [bRes, cRes] = await Promise.all([
        apiFetch(`/bookmarks?${qs.toString()}`),
        apiFetch('/bookmarks/collections'),
      ]);
      setBookmarks(bRes.data || []);
      setCollections(cRes.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, [selectedCol]);

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/bookmarks/collections', {
        method: 'POST',
        body: JSON.stringify({ name: colName, description: colDesc }),
      });
      setColName('');
      setColDesc('');
      setNewColOpen(false);
      showToast('Collection created!', 'success');
      loadAll();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCollection = async (id: string) => {
    try {
      await apiFetch(`/bookmarks/collections/${id}`, { method: 'DELETE' });
      if (selectedCol === id) setSelectedCol('all');
      showToast('Collection removed.', 'info');
      loadAll();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteBookmark = async (noteId: string) => {
    try {
      await apiFetch(`/bookmarks/${noteId}`, { method: 'DELETE' });
      showToast('Bookmark removed.', 'info');
      loadAll();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveEdit = async () => {
    try {
      await apiFetch(`/bookmarks/${editing.id}`, {
        method: 'PUT',
        body: JSON.stringify({ collectionId: editCol || null, personalNote: editNote }),
      });
      setEditing(null);
      showToast('Personal study note updated.', 'success');
      loadAll();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Badge variant="blue" className="mb-2">Private Study Space</Badge>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">Saved Notes & Bookmarks</h1>
          <p className="mt-1 text-sm text-slate-600">Only you can view your saved collections and personal study notes.</p>
        </div>
        <Button onClick={() => setNewColOpen(true)}>
          <FolderPlus className="h-4 w-4" /> New Collection
        </Button>
      </div>

      {/* Collections Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setSelectedCol('all')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${selectedCol === 'all' ? 'bg-navy-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}
        >
          All Saved ({bookmarks.length})
        </button>
        {collections.map((c) => (
          <div key={c.id} className="inline-flex items-center rounded-full border border-slate-200 bg-white overflow-hidden">
            <button
              onClick={() => setSelectedCol(c.id)}
              className={`px-3 py-1.5 text-xs font-semibold transition ${selectedCol === c.id ? 'bg-royal-600 text-white' : 'text-slate-700 hover:bg-slate-50'}`}
            >
              {c.name} ({c.items_count})
            </button>
            <button
              aria-label={`Delete ${c.name}`}
              onClick={() => handleDeleteCollection(c.id)}
              className="px-2 py-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 border-l border-slate-200"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>

      {/* Search saved notes */}
      <form onSubmit={(e) => { e.preventDefault(); loadAll(); }} className="flex gap-2 max-w-lg">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search saved notes or personal annotations..." className="pl-9" />
        </div>
        <Button type="submit" variant="outline">Filter</Button>
      </form>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : bookmarks.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-6 w-6" />}
          title="No saved notes yet"
          description="Explore the Educational Notes Library and click 'Save Note' to build your personal revision kit."
          action={<Link to="/notes"><Button>Browse Notes Library</Button></Link>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {bookmarks.map((b) => (
            <Card key={b.id} className="p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="blue">{b.category_name}</Badge>
                  {b.collection_name && <Badge variant="default">{b.collection_name}</Badge>}
                  {b.completed && <Badge variant="green"><CheckCircle2 className="h-3 w-3" /> Done</Badge>}
                </div>
                <div className="flex gap-1">
                  <button
                    aria-label="Edit bookmark"
                    onClick={() => { setEditing(b); setEditNote(b.personal_note || ''); setEditCol(b.collection_id || ''); }}
                    className="rounded-lg p-1.5 text-slate-400 hover:text-royal-600 hover:bg-blue-50"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    aria-label="Delete bookmark"
                    onClick={() => handleDeleteBookmark(b.note_id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <h2 className="text-base font-bold text-navy-900">{b.note_title}</h2>
              <p className="text-sm text-slate-600 line-clamp-2">{b.note_summary}</p>
              {b.personal_note && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-950">
                  <strong>My Note:</strong> {b.personal_note}
                </div>
              )}
              <div className="pt-2 border-t border-slate-100 mt-auto flex justify-end">
                <Link to={`/notes/${b.note_slug}`} className="inline-flex items-center gap-1 text-sm font-semibold text-royal-600 hover:underline">
                  Continue Reading <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Collection Modal */}
      <Modal open={newColOpen} onClose={() => setNewColOpen(false)} title="Create Custom Collection">
        <form onSubmit={handleCreateCollection} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Collection Name</label>
            <Input required value={colName} onChange={(e) => setColName(e.target.value)} placeholder="e.g., Semester Exam Notes" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description (Optional)</label>
            <Textarea rows={2} value={colDesc} onChange={(e) => setColDesc(e.target.value)} placeholder="Short description..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setNewColOpen(false)}>Cancel</Button>
            <Button type="submit">Create Collection</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Personal Note Modal */}
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit Bookmark & Study Note">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Collection</label>
            <Select value={editCol} onChange={(e) => setEditCol(e.target.value)}>
              <option value="">No collection</option>
              {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Personal Note</label>
            <Textarea rows={4} value={editNote} onChange={(e) => setEditNote(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={handleSaveEdit}>Save Changes</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
