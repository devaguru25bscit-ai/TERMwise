import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, CheckCircle2, Clock,
  Printer, Shield, BookOpen, Lightbulb, AlertTriangle, Scale, List, Calendar,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Card, Badge, Skeleton, Alert, Modal, Textarea, Select } from '../components/ui';
import { difficultyBadgeStyle, formatDate } from '../lib/utils';

export function NoteDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [note, setNote] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [scrollPct, setScrollPct] = useState(0);
  const [bmModal, setBmModal] = useState(false);
  const [collections, setCollections] = useState<any[]>([]);
  const [selectedCol, setSelectedCol] = useState('');
  const [personalNote, setPersonalNote] = useState('');
  const [savingProgress, setSavingProgress] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/notes/${slug}`)
      .then((res) => {
        setNote(res.data);
        setPersonalNote(res.data?.bookmark?.personal_note || '');
        setSelectedCol(res.data?.bookmark?.collection_id || '');
      })
      .catch(() => setNote(null))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (user) {
      apiFetch('/bookmarks/collections').then((r) => setCollections(r.data || [])).catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const pct = Math.round((h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100);
      setScrollPct(Math.max(0, Math.min(100, pct)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleMarkComplete = async () => {
    if (!user) {
      showToast('Please log in to track reading progress.', 'info');
      navigate('/login');
      return;
    }
    setSavingProgress(true);
    try {
      await apiFetch(`/notes/${note.id}/progress`, {
        method: 'POST',
        body: JSON.stringify({ progressPercent: 100, completed: true, timeSpentSeconds: note.reading_time_minutes * 60 }),
      });
      setNote((prev: any) => ({ ...prev, user_completed: true, user_progress: 100 }));
      showToast('Marked as completed! Dashboard progress updated.', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSavingProgress(false);
    }
  };

  const handleSaveBookmark = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await apiFetch('/bookmarks', {
        method: 'POST',
        body: JSON.stringify({
          noteId: note.id,
          collectionId: selectedCol || null,
          personalNote,
        }),
      });
      setNote((prev: any) => ({
        ...prev,
        is_bookmarked: true,
        bookmark: { collection_id: selectedCol || null, personal_note: personalNote },
      }));
      setBmModal(false);
      showToast('Saved to your bookmarks!', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleRemoveBookmark = async () => {
    try {
      await apiFetch(`/bookmarks/${note.id}`, { method: 'DELETE' });
      setNote((prev: any) => ({ ...prev, is_bookmarked: false, bookmark: null }));
      setBmModal(false);
      showToast('Bookmark removed.', 'info');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 space-y-5">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-14 w-3/4" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!note) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-navy-900">Educational Note Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">This note may have been moved or unpublished.</p>
        <Link to="/notes" className="inline-block mt-5"><Button>Back to Notes Library</Button></Link>
      </div>
    );
  }

  const calloutMeta: Record<string, { icon: any; variant: 'info' | 'warning' | 'success' }> = {
    info: { icon: BookOpen, variant: 'info' },
    tip: { icon: Lightbulb, variant: 'success' },
    warning: { icon: AlertTriangle, variant: 'warning' },
    example: { icon: Shield, variant: 'info' },
    law: { icon: Scale, variant: 'info' },
  };

  return (
    <div>
      {/* Sticky reading progress indicator */}
      <div className="fixed top-16 left-0 right-0 z-40 h-1 bg-slate-200 no-print">
        <div className="h-full bg-royal-600 transition-all duration-150" style={{ width: `${scrollPct}%` }} />
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 no-print">
          <Link to="/notes" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-royal-600">
            <ArrowLeft className="h-4 w-4" /> Back to Library
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={note.is_bookmarked ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => (user ? setBmModal(true) : navigate('/login'))}
            >
              {note.is_bookmarked ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
              {note.is_bookmarked ? 'Saved' : 'Save Note'}
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print / Export PDF
            </Button>
            <Button
              variant={note.user_completed ? 'secondary' : 'primary'}
              size="sm"
              disabled={savingProgress}
              onClick={handleMarkComplete}
            >
              <CheckCircle2 className="h-4 w-4" />
              {note.user_completed ? 'Completed' : 'Mark Complete'}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Table of Contents (Desktop Sidebar) */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-24 no-print">
            <Card className="p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                <List className="h-3.5 w-3.5" /> On This Page
              </p>
              <nav className="space-y-1.5 text-xs">
                <a href="#intro" className="block py-1 text-slate-600 hover:text-royal-600">Introduction</a>
                <a href="#objectives" className="block py-1 text-slate-600 hover:text-royal-600">Learning Objectives</a>
                {note.sections?.map((sec: any) => (
                  <a key={sec.id} href={`#sec-${sec.section_order}`} className="block py-1 text-slate-600 hover:text-royal-600 leading-snug">
                    {sec.heading}
                  </a>
                ))}
                <a href="#terminology" className="block py-1 text-slate-600 hover:text-royal-600">Key Terminology</a>
                <a href="#takeaways" className="block py-1 text-slate-600 hover:text-royal-600">Takeaways & Tips</a>
                <a href="#references" className="block py-1 text-slate-600 hover:text-royal-600">Legal References</a>
              </nav>
              <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500">
                Reading progress: <strong className="text-navy-900">{scrollPct}%</strong>
              </div>
            </Card>
          </aside>

          {/* Main Reading Article */}
          <article className="lg:col-span-9 space-y-6 print-container">
            <Card className="p-6 sm:p-10">
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <Badge variant="blue">{note.category_name}</Badge>
                <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${difficultyBadgeStyle(note.difficulty)}`}>
                  {note.difficulty}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" /> {note.reading_time_minutes} min read
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Calendar className="h-3.5 w-3.5" /> Verified {formatDate(note.last_verified_date)}
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-extrabold text-navy-900 tracking-tight leading-tight">
                {note.title}
              </h1>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">{note.summary}</p>

              <hr className="my-6 border-slate-200" />

              {/* Introduction */}
              <section id="intro" className="scroll-mt-24">
                <h2 className="text-lg font-bold text-navy-900 mb-2">Introduction</h2>
                <p className="text-[15px] text-slate-700 leading-7">{note.introduction}</p>
              </section>

              {/* Learning Objectives */}
              {note.learning_objectives?.length > 0 && (
                <section id="objectives" className="mt-7 scroll-mt-24 rounded-xl bg-blue-50/70 border border-blue-100 p-5">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-royal-800 mb-2.5">Learning Objectives</h2>
                  <ul className="space-y-1.5 text-sm text-navy-900">
                    {note.learning_objectives.map((obj: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-royal-600 shrink-0 mt-0.5" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Structured Sections */}
              <div className="mt-8 space-y-8">
                {note.sections?.map((sec: any) => {
                  const meta = sec.callout_type ? calloutMeta[sec.callout_type] : null;
                  const CalloutIcon = meta?.icon || BookOpen;
                  return (
                    <section key={sec.id} id={`sec-${sec.section_order}`} className="scroll-mt-24">
                      <h2 className="text-xl font-bold text-navy-900 mb-2.5">{sec.heading}</h2>
                      <p className="text-[15px] text-slate-700 leading-7 whitespace-pre-line">{sec.content}</p>
                      {sec.callout_text && meta && (
                        <Alert variant={meta.variant} className="mt-4 flex items-start gap-2.5">
                          <CalloutIcon className="h-4 w-4 shrink-0 mt-0.5" />
                          <span>{sec.callout_text}</span>
                        </Alert>
                      )}
                    </section>
                  );
                })}
              </div>

              {/* Terminology Highlights */}
              {note.terminology?.length > 0 && (
                <section id="terminology" className="mt-10 scroll-mt-24">
                  <h2 className="text-lg font-bold text-navy-900 mb-3">Important Legal Terminology</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {note.terminology.map((t: any, idx: number) => (
                      <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <dt className="text-sm font-bold text-royal-700">{t.term}</dt>
                        <dd className="mt-1 text-xs text-slate-700 leading-relaxed">{t.definition}</dd>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Examples */}
              {note.examples?.length > 0 && (
                <section className="mt-8">
                  <h2 className="text-lg font-bold text-navy-900 mb-2.5">Realistic Examples</h2>
                  <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
                    {note.examples.map((ex: string, idx: number) => (
                      <li key={idx} className="leading-relaxed">{ex}</li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Key Points & Awareness Tips */}
              <section id="takeaways" className="mt-8 scroll-mt-24 grid grid-cols-1 md:grid-cols-2 gap-4">
                {note.key_points?.length > 0 && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-5">
                    <h3 className="text-sm font-bold text-emerald-900 mb-2">Key Takeaways</h3>
                    <ul className="space-y-1.5 text-xs text-emerald-950 list-disc pl-4 leading-relaxed">
                      {note.key_points.map((kp: string, idx: number) => <li key={idx}>{kp}</li>)}
                    </ul>
                  </div>
                )}
                {note.awareness_tips?.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-5">
                    <h3 className="text-sm font-bold text-amber-900 mb-2">Practical Awareness Tips</h3>
                    <ul className="space-y-1.5 text-xs text-amber-950 list-disc pl-4 leading-relaxed">
                      {note.awareness_tips.map((tip: string, idx: number) => <li key={idx}>{tip}</li>)}
                    </ul>
                  </div>
                )}
              </section>

              {/* Legal References */}
              {note.legal_references?.length > 0 && (
                <section id="references" className="mt-8 scroll-mt-24 border-t border-slate-200 pt-6">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-2.5">Relevant Legal References</h2>
                  <ul className="space-y-1.5 text-xs text-slate-600">
                    {note.legal_references.map((r: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Scale className="h-3.5 w-3.5 text-royal-600 shrink-0 mt-0.5" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 text-[11px] text-slate-400">
                    Last verified: {formatDate(note.last_verified_date)} • Educational awareness only, not personalized legal advice.
                  </p>
                </section>
              )}
            </Card>

            {/* Previous / Next Navigation */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 no-print">
              {note.prevNote ? (
                <Link to={`/notes/${note.prevNote.slug}`} className="rounded-xl border border-slate-200 bg-white p-4 hover:border-royal-300 transition">
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    <ArrowLeft className="h-3.5 w-3.5" /> Previous Note
                  </span>
                  <p className="mt-1 text-sm font-semibold text-navy-900 line-clamp-1">{note.prevNote.title}</p>
                </Link>
              ) : <div />}
              {note.nextNote && (
                <Link to={`/notes/${note.nextNote.slug}`} className="rounded-xl border border-slate-200 bg-white p-4 hover:border-royal-300 transition text-right">
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    Next Note <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                  <p className="mt-1 text-sm font-semibold text-navy-900 line-clamp-1">{note.nextNote.title}</p>
                </Link>
              )}
            </div>

            {/* Related Notes */}
            {note.related?.length > 0 && (
              <div className="no-print">
                <h3 className="text-base font-bold text-navy-900 mb-3">Related Educational Notes</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {note.related.map((rel: any) => (
                    <Link key={rel.slug} to={`/notes/${rel.slug}`} className="rounded-xl border border-slate-200 bg-white p-4 hover:shadow-elevated transition">
                      <span className="text-[11px] font-medium text-royal-600">{rel.category_name}</span>
                      <p className="mt-1 text-sm font-semibold text-navy-900 line-clamp-2">{rel.title}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </article>
        </div>
      </div>

      {/* Save Bookmark Modal */}
      <Modal
        open={bmModal}
        onClose={() => setBmModal(false)}
        title="Save to Bookmarks"
        subtitle="Organize into a collection and attach your own study note."
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Collection (Optional)</label>
            <Select value={selectedCol} onChange={(e) => setSelectedCol(e.target.value)}>
              <option value="">No specific collection</option>
              {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Personal Study Note</label>
            <Textarea
              rows={4}
              value={personalNote}
              onChange={(e) => setPersonalNote(e.target.value)}
              placeholder="Write key takeaways, exam reminders, or questions..."
            />
          </div>
          <div className="flex items-center justify-between gap-2 pt-2">
            {note.is_bookmarked ? (
              <Button variant="danger" size="sm" onClick={handleRemoveBookmark}>Remove Bookmark</Button>
            ) : <div />}
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setBmModal(false)}>Cancel</Button>
              <Button onClick={handleSaveBookmark}>Save Bookmark</Button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
