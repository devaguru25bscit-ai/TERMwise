import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search, Clock, Bookmark, CheckCircle2, ArrowRight, SlidersHorizontal, X, TrendingUp, History,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Button, Card, Badge, Select, Skeleton, EmptyState } from '../components/ui';
import { CategoryIcon } from '../components/CategoryIcon';
import { difficultyBadgeStyle, highlightTextParts, formatDate } from '../lib/utils';

function Highlighted({ text, query }: { text: string; query: string }) {
  const parts = highlightTextParts(text, query);
  return (
    <>
      {parts.map((p, idx) =>
        p.match ? (
          <mark key={idx} className="bg-amber-200/80 text-navy-950 rounded px-0.5">
            {p.text}
          </mark>
        ) : (
          <React.Fragment key={idx}>{p.text}</React.Fragment>
        )
      )}
    </>
  );
}

export function NotesLibraryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [queryInput, setQueryInput] = useState(searchParams.get('q') || '');
  const activeQuery = searchParams.get('q') || '';
  const activeCategory = searchParams.get('category') || 'all';
  const activeDifficulty = searchParams.get('difficulty') || 'all';
  const activeSort = searchParams.get('sort') || 'recommended';
  const activePage = Number(searchParams.get('page') || 1);

  const [categories, setCategories] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>({ page: 1, total: 0, totalPages: 1, recommendations: [] });
  const [loading, setLoading] = useState(true);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [history, setHistory] = useState<{ recent: string[]; popular: string[] }>({ recent: [], popular: [] });

  useEffect(() => {
    apiFetch('/notes/categories').then((r) => setCategories(r.data)).catch(() => {});
    apiFetch('/notes/search/history').then((r) => setHistory(r.data)).catch(() => {});
  }, []);

  const loadNotes = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (activeQuery) qs.set('q', activeQuery);
      if (activeCategory !== 'all') qs.set('category', activeCategory);
      if (activeDifficulty !== 'all') qs.set('difficulty', activeDifficulty);
      qs.set('sort', activeSort);
      qs.set('page', String(activePage));
      qs.set('limit', '9');
      const res = await apiFetch(`/notes?${qs.toString()}`);
      setNotes(res.data || []);
      setMeta(res.meta || { page: 1, total: 0, totalPages: 1, recommendations: [] });
    } catch {
      setNotes([]);
    } finally {
      setLoading(false);
    }
  }, [activeQuery, activeCategory, activeDifficulty, activeSort, activePage]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  useEffect(() => {
    if (!showSuggest) return;
    const t = window.setTimeout(() => {
      apiFetch(`/notes/search/suggestions?q=${encodeURIComponent(queryInput.trim())}`)
        .then((r) => setSuggestions(r.data?.suggestions || []))
        .catch(() => {});
    }, 180);
    return () => window.clearTimeout(t);
  }, [queryInput, showSuggest]);

  const updateParam = (updates: Record<string, string>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (!v || v === 'all') next.delete(k);
      else next.set(k, v);
    });
    if (!('page' in updates)) next.delete('page');
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggest(false);
    updateParam({ q: queryInput.trim() });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <Badge variant="blue" className="mb-2">15 Categories • Beginner to Advanced</Badge>
        <h1 className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">Educational Notes Library</h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
          Search across titles, legal terminology, key points, and verified statutes to understand online terms clearly.
        </p>
      </div>

      {/* Advanced Search & Filters Bar */}
      <Card className="p-4 sm:p-5 mb-7">
        <form onSubmit={handleSearchSubmit} className="relative flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={queryInput}
              onFocus={() => setShowSuggest(true)}
              onBlur={() => setTimeout(() => setShowSuggest(false), 180)}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search titles, legal terms (e.g. clickwrap, DPDP, indemnification, refunds)..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-9 py-2.5 text-sm focus:border-royal-600 focus:outline-none focus:ring-4 focus:ring-blue-100"
            />
            {queryInput && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => { setQueryInput(''); updateParam({ q: '' }); }}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            {/* Real-time Suggestions Dropdown */}
            {showSuggest && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-12 z-30 rounded-xl border border-slate-200 bg-white shadow-elevated overflow-hidden">
                {suggestions.map((s, i) => (
                  <Link
                    key={i}
                    to={s.type === 'note' ? `/notes/${s.slug}` : `/flashcards?term=${encodeURIComponent(s.title)}`}
                    className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-blue-50 transition border-b border-slate-50 last:border-0"
                  >
                    <span className="font-medium text-navy-900 truncate">{s.title}</span>
                    <span className="text-xs text-slate-500 ml-3 shrink-0">{s.type === 'note' ? 'Note' : 'Term'}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <Button type="submit" size="md" className="sm:w-auto w-full">
            <Search className="h-4 w-4" /> Search
          </Button>
        </form>

        {/* Filter Controls */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Category</label>
            <Select value={activeCategory} onChange={(e) => updateParam({ category: e.target.value })}>
              <option value="all">All 15 Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>{c.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Difficulty</label>
            <Select value={activeDifficulty} onChange={(e) => updateParam({ difficulty: e.target.value })}>
              <option value="all">All Levels</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </Select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Sort By</label>
            <Select value={activeSort} onChange={(e) => updateParam({ sort: e.target.value })}>
              <option value="recommended">Recommended Order</option>
              <option value="popular">Most Popular</option>
              <option value="newest">Recently Updated</option>
              <option value="shortest">Shortest Read First</option>
              <option value="title">Alphabetical (A–Z)</option>
            </Select>
          </div>
        </div>

        {/* Popular & Recent Searches */}
        {(history.popular.length > 0 || history.recent.length > 0) && (
          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
            {history.recent.length > 0 && (
              <>
                <span className="inline-flex items-center gap-1 font-medium text-slate-500">
                  <History className="h-3.5 w-3.5" /> Recent:
                </span>
                {history.recent.slice(0, 3).map((q) => (
                  <button
                    key={`r-${q}`}
                    type="button"
                    onClick={() => { setQueryInput(q); updateParam({ q }); }}
                    className="rounded-full bg-blue-50 text-royal-700 px-2.5 py-0.5 hover:bg-blue-100"
                  >
                    {q}
                  </button>
                ))}
              </>
            )}
            <span className="inline-flex items-center gap-1 font-medium text-slate-500 ml-1">
              <TrendingUp className="h-3.5 w-3.5" /> Popular:
            </span>
            {history.popular.slice(0, 5).map((q) => (
              <button
                key={`p-${q}`}
                type="button"
                onClick={() => { setQueryInput(q); updateParam({ q }); }}
                className="rounded-full bg-slate-100 text-slate-700 px-2.5 py-0.5 hover:bg-slate-200"
              >
                {q}
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Results Count */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 text-sm text-slate-600">
        <p className="inline-flex items-center gap-1.5">
          <SlidersHorizontal className="h-4 w-4 text-slate-400" />
          Showing <strong className="text-navy-900">{meta.total}</strong> educational {meta.total === 1 ? 'note' : 'notes'}
          {activeQuery && <> for <strong className="text-royal-700">“{activeQuery}”</strong></>}
        </p>
        {(activeQuery || activeCategory !== 'all' || activeDifficulty !== 'all') && (
          <button
            onClick={() => { setQueryInput(''); setSearchParams({}); }}
            className="text-xs font-semibold text-royal-600 hover:underline"
          >
            Reset all filters
          </button>
        )}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="p-5 space-y-3">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-16 w-full" />
            </Card>
          ))}
        </div>
      ) : notes.length === 0 ? (
        <div className="space-y-6">
          <EmptyState
            icon={<Search className="h-6 w-6" />}
            title="No matching notes found"
            description="Try broader keywords like 'privacy', 'subscription', 'consumer', or clear your category filter."
            action={<Button variant="outline" onClick={() => { setQueryInput(''); setSearchParams({}); }}>Clear Search & Filters</Button>}
          />
          {meta.recommendations?.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-navy-900 mb-3">Recommended Topics Instead</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {meta.recommendations.map((rec: any) => (
                  <Link key={rec.slug} to={`/notes/${rec.slug}`} className="rounded-xl border border-slate-200 bg-white p-4 hover:border-royal-300 transition">
                    <p className="text-xs text-royal-600 font-medium">{rec.category_name}</p>
                    <p className="text-sm font-semibold text-navy-900 mt-1">{rec.title}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {notes.map((note) => (
            <Card key={note.id} className="flex flex-col p-5 hover:shadow-elevated hover:border-blue-200 transition-all">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: note.category_color || '#1d4ed8' }}
                  >
                    <CategoryIcon name={note.category_icon} className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-medium text-slate-600 truncate">{note.category_name}</span>
                </div>
                {note.is_bookmarked && <Bookmark className="h-4 w-4 fill-royal-600 text-royal-600 shrink-0" />}
              </div>

              <h2 className="text-base font-bold text-navy-900 leading-snug">
                <Highlighted text={note.title} query={activeQuery} />
              </h2>
              <p className="mt-2 text-sm text-slate-600 line-clamp-3 flex-1 leading-relaxed">
                <Highlighted text={note.summary} query={activeQuery} />
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${difficultyBadgeStyle(note.difficulty)}`}>
                  {note.difficulty}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Clock className="h-3 w-3" /> {note.reading_time_minutes} min
                </span>
                {note.user_completed && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 ml-auto">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                  </span>
                )}
              </div>

              <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">Verified {formatDate(note.last_verified_date)}</span>
                <Link
                  to={`/notes/${note.slug}`}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-royal-600 hover:text-royal-700"
                >
                  Open Note <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {meta.totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={activePage <= 1}
            onClick={() => updateParam({ page: String(activePage - 1) })}
          >
            Previous
          </Button>
          <span className="text-sm text-slate-600 px-3">
            Page <strong>{activePage}</strong> of <strong>{meta.totalPages}</strong>
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={activePage >= meta.totalPages}
            onClick={() => updateParam({ page: String(activePage + 1) })}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
