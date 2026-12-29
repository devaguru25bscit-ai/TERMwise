import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Shuffle, RotateCw, ChevronLeft, ChevronRight, CheckCircle2, Bookmark, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Card, Badge, ProgressBar, Skeleton } from '../components/ui';

export function FlashcardsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [cards, setCards] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [revisionOnly, setRevisionOnly] = useState(false);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    apiFetch('/learning/flashcards')
      .then((res) => {
        const list = res.data || [];
        setCards(list);
        const termParam = searchParams.get('term');
        if (termParam) {
          const idx = list.findIndex((c: any) => c.term.toLowerCase() === termParam.toLowerCase());
          if (idx >= 0) setIndex(idx);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const visibleCards = revisionOnly ? cards.filter((c) => c.status !== 'learned') : cards;
  const safeIndex = Math.min(index, Math.max(0, visibleCards.length - 1));
  const current = visibleCards[safeIndex];
  const learnedCount = cards.filter((c) => c.status === 'learned').length;
  const pct = cards.length ? Math.round((learnedCount / cards.length) * 100) : 0;

  const handleShuffle = () => {
    setCards((prev) => [...prev].sort(() => Math.random() - 0.5));
    setIndex(0);
    setFlipped(false);
    showToast('Cards shuffled!', 'info');
  };

  const updateStatus = async (status: 'learned' | 'review' | 'unlearned') => {
    if (!current) return;
    if (!user) {
      showToast('Log in to save flashcard progress permanently.', 'info');
      navigate('/login');
      return;
    }
    try {
      await apiFetch(`/learning/flashcards/${current.id}/progress`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      setCards((prev) => prev.map((c) => (c.id === current.id ? { ...c, status } : c)));
      showToast(status === 'learned' ? 'Marked as Learned!' : 'Added to Revision queue.', 'success');
      if (safeIndex < visibleCards.length - 1) {
        setFlipped(false);
        setIndex(safeIndex + 1);
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Badge variant="blue" className="mb-2">Legal Terminology Deck</Badge>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">Interactive Flashcards</h1>
          <p className="mt-1 text-sm text-slate-600">Click the card to flip between beginner-friendly definitions and examples.</p>
        </div>
        <div className="flex gap-2">
          <Button variant={revisionOnly ? 'secondary' : 'outline'} size="sm" onClick={() => { setRevisionOnly((r) => !r); setIndex(0); setFlipped(false); }}>
            <Bookmark className="h-4 w-4" /> {revisionOnly ? 'Showing Unlearned' : 'Revision Mode'}
          </Button>
          <Button variant="outline" size="sm" onClick={handleShuffle}>
            <Shuffle className="h-4 w-4" /> Shuffle
          </Button>
        </div>
      </div>

      {/* Progress Strip */}
      <Card className="p-4 flex items-center justify-between gap-4">
        <div className="flex-1">
          <div className="flex justify-between text-xs font-medium text-slate-600 mb-1.5">
            <span>Mastery Progress</span>
            <span className="font-bold text-navy-900">{learnedCount}/{cards.length} Learned ({pct}%)</span>
          </div>
          <ProgressBar value={pct} />
        </div>
      </Card>

      {!current ? (
        <Card className="p-10 text-center space-y-3">
          <Sparkles className="h-8 w-8 text-emerald-600 mx-auto" />
          <h2 className="text-lg font-bold text-navy-900">All Cards Learned!</h2>
          <p className="text-sm text-slate-600">You’ve mastered every term in revision mode.</p>
          <Button onClick={() => setRevisionOnly(false)}>View Full Deck</Button>
        </Card>
      ) : (
        <>
          {/* 3D Flip Card */}
          <div
            role="button"
            tabIndex={0}
            aria-label="Flip flashcard"
            onClick={() => setFlipped((f) => !f)}
            onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlipped((f) => !f); } }}
            className="perspective-1000 cursor-pointer select-none"
          >
            <div className={`relative h-80 w-full transition-transform duration-500 preserve-3d ${flipped ? 'rotate-y-180' : ''}`}>
              {/* Front */}
              <div className="absolute inset-0 backface-hidden rounded-3xl border border-slate-200 bg-white shadow-elevated p-8 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <Badge variant="blue">{current.category_name}</Badge>
                  <Badge variant={current.status === 'learned' ? 'green' : current.status === 'review' ? 'amber' : 'default'} className="capitalize">
                    {current.status}
                  </Badge>
                </div>
                <div className="text-center">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-2">Legal Term</p>
                  <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-900 tracking-tight">{current.term}</h2>
                </div>
                <p className="text-center text-xs text-slate-400 inline-flex items-center justify-center gap-1.5">
                  <RotateCw className="h-3.5 w-3.5" /> Tap or press Space to reveal definition
                </p>
              </div>

              {/* Back */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl border border-royal-700 bg-navy-900 text-white shadow-elevated p-8 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-300">{current.term}</span>
                  <span className="text-[11px] capitalize text-slate-300">{current.difficulty}</span>
                </div>
                <div className="space-y-3">
                  <p className="text-base sm:text-lg font-medium leading-relaxed">{current.definition}</p>
                  <div className="rounded-xl bg-white/10 p-3 text-xs text-blue-100 leading-relaxed">
                    <strong className="text-white">Example:</strong> {current.example}
                  </div>
                  {current.tip && <p className="text-xs text-amber-200">Tip: {current.tip}</p>}
                </div>
                <p className="text-center text-[11px] text-slate-400">Tap to flip back</p>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button variant="outline" onClick={() => { setFlipped(false); setIndex((i) => Math.max(0, i - 1)); }} disabled={safeIndex === 0}>
              <ChevronLeft className="h-4 w-4" /> Prev
            </Button>

            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => updateStatus('review')}>
                Mark for Review
              </Button>
              <Button variant="primary" size="sm" onClick={() => updateStatus('learned')}>
                <CheckCircle2 className="h-4 w-4" /> Learned
              </Button>
            </div>

            <Button variant="outline" onClick={() => { setFlipped(false); setIndex((i) => Math.min(visibleCards.length - 1, i + 1)); }} disabled={safeIndex >= visibleCards.length - 1}>
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-center text-xs text-slate-500">Card {safeIndex + 1} of {visibleCards.length}</p>
        </>
      )}
    </div>
  );
}
