import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileCheck, Lightbulb, CheckCircle2, XCircle, ArrowRight, RotateCcw } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Card, Badge, Alert, Skeleton } from '../components/ui';
import { difficultyBadgeStyle } from '../lib/utils';

export function PracticeActivitiesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [hintsShown, setHintsShown] = useState<Record<string, boolean>>({});
  const [result, setResult] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    apiFetch('/learning/activities')
      .then((res) => setActivities(res.data || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [user]);

  const handleOpen = (act: any) => {
    setSelected(act);
    setAnswers({});
    setHintsShown({});
    setResult(null);
  };

  const handleSubmit = async () => {
    if (!user) {
      showToast('Please log in to submit and save your activity score.', 'info');
      navigate('/login');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch(`/learning/activities/${selected.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      });
      setResult(res.data);
      showToast(`Activity graded: ${res.data.score}/${res.data.max_score}`, 'success');
      load();
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (selected) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
        <button onClick={() => setSelected(null)} className="text-xs font-semibold text-slate-500 hover:text-royal-600">
          ← Back to Practice Activities
        </button>

        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${difficultyBadgeStyle(selected.difficulty)}`}>
              {selected.difficulty}
            </span>
            <Badge variant="blue">Max {selected.max_score} pts</Badge>
          </div>
          <h1 className="text-2xl font-bold text-navy-900">{selected.title}</h1>
          <p className="text-sm text-slate-600">{selected.prompt_text}</p>

          <div className="rounded-xl bg-slate-900 text-slate-100 p-5 text-sm leading-relaxed whitespace-pre-line font-normal border border-slate-800">
            {selected.document_excerpt}
          </div>
        </Card>

        {result && (
          <Alert variant={result.score >= 70 ? 'success' : 'warning'} title={`Score: ${result.score}/${result.max_score} (${result.correctCount}/${result.total} correct)`}>
            Review the detailed clause explanations below and retry anytime to improve your score.
          </Alert>
        )}

        <div className="space-y-4">
          {selected.tasks.map((task: any, idx: number) => {
            const fb = result?.feedback?.find((f: any) => f.id === task.id);
            return (
              <Card key={task.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-sm sm:text-base font-semibold text-navy-900">
                    {idx + 1}. {task.question}
                  </h2>
                  {!fb && (
                    <button
                      type="button"
                      onClick={() => setHintsShown((p) => ({ ...p, [task.id]: !p[task.id] }))}
                      className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:underline shrink-0"
                    >
                      <Lightbulb className="h-3.5 w-3.5" /> Hint
                    </button>
                  )}
                </div>

                {hintsShown[task.id] && !fb && (
                  <p className="text-xs rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-amber-900">
                    Hint: {task.hint}
                  </p>
                )}

                <div className="space-y-2">
                  {task.options.map((opt: string, oi: number) => {
                    let cls = 'border-slate-200 bg-white hover:border-royal-300';
                    if (fb) {
                      if (oi === fb.correctIndex) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                      else if (oi === fb.selectedIndex && !fb.isCorrect) cls = 'border-red-400 bg-red-50 text-red-950';
                      else cls = 'border-slate-200 bg-slate-50 opacity-75';
                    } else if (answers[task.id] === oi) {
                      cls = 'border-royal-600 bg-blue-50 text-navy-900';
                    }
                    return (
                      <button
                        key={oi}
                        disabled={Boolean(fb)}
                        onClick={() => setAnswers((p) => ({ ...p, [task.id]: oi }))}
                        className={`w-full rounded-xl border px-4 py-2.5 text-left text-sm font-medium transition flex items-center justify-between ${cls}`}
                      >
                        <span>{opt}</span>
                        {fb && oi === fb.correctIndex && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
                        {fb && oi === fb.selectedIndex && !fb.isCorrect && <XCircle className="h-4 w-4 text-red-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {fb && (
                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 leading-relaxed">
                    <strong>Explanation:</strong> {fb.explanation}
                  </p>
                )}
              </Card>
            );
          })}
        </div>

        <div className="flex justify-end gap-3">
          {result ? (
            <Button onClick={() => handleOpen(selected)}>
              <RotateCcw className="h-4 w-4" /> Retry Activity
            </Button>
          ) : (
            <Button
              size="lg"
              disabled={submitting || Object.keys(answers).length < selected.tasks.length}
              onClick={handleSubmit}
            >
              {submitting ? 'Grading...' : 'Submit Activity'}
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Badge variant="blue" className="mb-2">7 Hands-On Labs</Badge>
        <h1 className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">Practice Activities</h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
          Sharpen your eye by auditing fictional checkout agreements, spotting hidden renewals, matching terminology, and decoding refund rules.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-44 w-full" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {activities.map((a) => (
            <Card key={a.id} className="p-5 flex flex-col hover:shadow-elevated transition">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${difficultyBadgeStyle(a.difficulty)}`}>
                  {a.difficulty}
                </span>
                {a.best_score !== null && (
                  <Badge variant="green">Best: {a.best_score}/{a.max_score}</Badge>
                )}
              </div>
              <div className="flex items-start gap-2.5 mb-2">
                <FileCheck className="h-5 w-5 text-royal-600 shrink-0 mt-0.5" />
                <h2 className="text-base font-bold text-navy-900 leading-snug">{a.title}</h2>
              </div>
              <p className="text-sm text-slate-600 flex-1 leading-relaxed">{a.description}</p>
              <Button className="mt-5 w-full" variant={a.best_score !== null ? 'outline' : 'primary'} onClick={() => handleOpen(a)}>
                {a.best_score !== null ? 'Practice Again' : 'Start Activity'} <ArrowRight className="h-4 w-4" />
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
