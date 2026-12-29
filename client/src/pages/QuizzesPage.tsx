import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock, CheckCircle2, XCircle, Trophy, RotateCcw, ArrowRight, History, HelpCircle,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Card, Badge, ProgressBar, Skeleton, Alert } from '../components/ui';
import { difficultyBadgeStyle, formatDate, formatMinutes } from '../lib/utils';

export function QuizzesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [difficulty, setDifficulty] = useState('all');
  const [loading, setLoading] = useState(true);

  // Active Quiz Session State
  const [activeQuiz, setActiveQuiz] = useState<any>(null);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [instantFeedback, setInstantFeedback] = useState<Record<string, { isCorrect: boolean; correctIndex: number; explanation: string }>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadList = async () => {
    setLoading(true);
    try {
      const qs = difficulty !== 'all' ? `?difficulty=${difficulty}` : '';
      const qRes = await apiFetch(`/quizzes${qs}`);
      setQuizzes(qRes.data || []);
      if (user) {
        const aRes = await apiFetch('/quizzes/attempts/me');
        setAttempts(aRes.data || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadList(); }, [difficulty, user]);

  // Quiz Timer
  useEffect(() => {
    if (!activeQuiz || result) return;
    const id = window.setInterval(() => {
      setElapsed((e) => e + 1);
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeQuiz, result]);

  const startQuiz = async (slug: string) => {
    try {
      const res = await apiFetch(`/quizzes/${slug}`);
      setActiveQuiz(res.data);
      setQIndex(0);
      setAnswers({});
      setInstantFeedback({});
      setResult(null);
      setElapsed(0);
      setSecondsLeft((res.data.time_limit_minutes || 10) * 60);
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleSelectOption = async (questionId: string, idx: number) => {
    if (instantFeedback[questionId]) return; // lock after answer revealed for learning feedback
    setAnswers((prev) => ({ ...prev, [questionId]: idx }));
    try {
      const res = await apiFetch(`/quizzes/${activeQuiz.slug}/check-answer`, {
        method: 'POST',
        body: JSON.stringify({ questionId, selectedIndex: idx }),
      });
      setInstantFeedback((prev) => ({ ...prev, [questionId]: res.data }));
    } catch {
      // silent
    }
  };

  const handleSubmitQuiz = async () => {
    if (!user) {
      showToast('Sign in to save your quiz score to the database!', 'info');
      navigate('/login');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch(`/quizzes/${activeQuiz.slug}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers, timeTakenSeconds: elapsed }),
      });
      setResult(res.data);
      showToast(res.message, res.data.passed ? 'success' : 'info');
      loadList();
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // --- Result Summary Screen ---
  if (activeQuiz && result) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
        <Card className="p-8 text-center">
          <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl ${result.passed ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
            <Trophy className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold text-navy-900">{result.passed ? 'Quiz Passed!' : 'Keep Practicing!'}</h1>
          <p className="text-sm text-slate-600 mt-1">{result.quizTitle}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-6">
            <div>
              <p className="text-3xl font-extrabold text-navy-900">{result.percentage}%</p>
              <p className="text-xs text-slate-500">Score (Pass: {result.passingScore}%)</p>
            </div>
            <div>
              <p className="text-3xl font-extrabold text-royal-600">{result.score}/{result.total}</p>
              <p className="text-xs text-slate-500">Correct Answers</p>
            </div>
            <div>
              <p className="text-3xl font-extrabold text-slate-800">{formatMinutes(result.timeTakenSeconds)}</p>
              <p className="text-xs text-slate-500">Time Taken</p>
            </div>
          </div>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button onClick={() => startQuiz(activeQuiz.slug)}>
              <RotateCcw className="h-4 w-4" /> Retry Quiz
            </Button>
            <Button variant="outline" onClick={() => { setActiveQuiz(null); setResult(null); }}>
              Back to All Quizzes
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-bold text-navy-900 mb-4">Question Review & Explanations</h2>
          <div className="space-y-4">
            {result.results.map((r: any, idx: number) => (
              <div key={r.questionId} className={`rounded-xl border p-4 ${r.isCorrect ? 'border-emerald-200 bg-emerald-50/40' : 'border-red-200 bg-red-50/40'}`}>
                <div className="flex items-start gap-2">
                  {r.isCorrect ? <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" /> : <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />}
                  <div className="text-sm">
                    <p className="font-semibold text-navy-900">{idx + 1}. {r.questionText}</p>
                    <p className="text-xs text-slate-700 mt-1">
                      <strong>Correct answer:</strong> {r.options[r.correctIndex]}
                    </p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{r.explanation}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  // --- Active Quiz Runner ---
  if (activeQuiz) {
    const q = activeQuiz.questions[qIndex];
    const fb = instantFeedback[q.id];
    const selected = answers[q.id];
    const answeredCount = Object.keys(answers).length;
    const progressPct = Math.round(((qIndex + 1) / activeQuiz.questions.length) * 100);

    return (
      <div className="mx-auto max-w-3xl px-4 py-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button onClick={() => setActiveQuiz(null)} className="text-xs font-medium text-slate-500 hover:text-royal-600 mb-1">
              ← Exit Quiz
            </button>
            <h1 className="text-lg font-bold text-navy-900">{activeQuiz.title}</h1>
          </div>
          <Badge variant={secondsLeft < 60 ? 'red' : 'blue'} className="text-sm py-1 px-3">
            <Clock className="h-4 w-4" /> {formatTimer(secondsLeft)}
          </Badge>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-slate-500">
            <span>Question {qIndex + 1} of {activeQuiz.questions.length}</span>
            <span>{answeredCount} answered</span>
          </div>
          <ProgressBar value={progressPct} />
        </div>

        <Card className="p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap gap-2">
            <Badge variant="default" className="uppercase text-[10px]">
              {q.question_type === 'true_false' ? 'True / False' : q.question_type === 'scenario' ? 'Scenario' : 'Multiple Choice'}
            </Badge>
            {q.topic_tag && <Badge variant="blue">{q.topic_tag}</Badge>}
            <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${difficultyBadgeStyle(q.difficulty)}`}>
              {q.difficulty}
            </span>
          </div>

          {q.scenario_text && (
            <div className="rounded-xl bg-slate-50 border-l-4 border-royal-600 p-4 text-sm italic text-slate-700">
              {q.scenario_text}
            </div>
          )}

          <h2 className="text-lg font-bold text-navy-900 leading-snug">{q.question_text}</h2>

          <div className="space-y-2.5">
            {q.options.map((opt: string, idx: number) => {
              let style = 'border-slate-200 bg-white hover:border-royal-300 hover:bg-blue-50/40';
              if (fb) {
                if (idx === fb.correctIndex) style = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                else if (idx === selected && !fb.isCorrect) style = 'border-red-400 bg-red-50 text-red-950';
                else style = 'border-slate-200 bg-slate-50 opacity-70';
              } else if (selected === idx) {
                style = 'border-royal-600 bg-blue-50';
              }
              return (
                <button
                  key={idx}
                  disabled={Boolean(fb)}
                  onClick={() => handleSelectOption(q.id, idx)}
                  className={`w-full rounded-xl border px-4 py-3 text-left text-sm font-medium transition flex items-center gap-3 ${style}`}
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="flex-1">{opt}</span>
                  {fb && idx === fb.correctIndex && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
                  {fb && idx === selected && !fb.isCorrect && <XCircle className="h-4 w-4 text-red-600 shrink-0" />}
                </button>
              );
            })}
          </div>

          {fb && (
            <Alert variant={fb.isCorrect ? 'success' : 'warning'} title={fb.isCorrect ? 'Correct!' : 'Not quite right'}>
              {fb.explanation}
            </Alert>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <Button variant="outline" size="sm" disabled={qIndex === 0} onClick={() => setQIndex((i) => i - 1)}>
              Previous
            </Button>
            {qIndex < activeQuiz.questions.length - 1 ? (
              <Button size="sm" onClick={() => setQIndex((i) => i + 1)}>
                Next Question <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button size="sm" disabled={submitting} onClick={handleSubmitQuiz}>
                {submitting ? 'Submitting...' : 'Finish & Save Score'}
              </Button>
            )}
          </div>
        </Card>
      </div>
    );
  }

  // --- Quiz Catalog ---
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Badge variant="blue" className="mb-2">105+ Original Questions</Badge>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">Interactive Quiz System</h1>
          <p className="mt-1.5 text-sm text-slate-600">Multiple-choice, True/False, and scenario-based quizzes with instant feedback and explanations.</p>
        </div>
        <div className="flex gap-2">
          {['all', 'beginner', 'intermediate', 'advanced'].map((lvl) => (
            <button
              key={lvl}
              onClick={() => setDifficulty(lvl)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                difficulty === lvl ? 'bg-navy-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-48 w-full" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {quizzes.map((q) => (
            <Card key={q.id} className="p-5 flex flex-col hover:shadow-elevated transition">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${difficultyBadgeStyle(q.difficulty)}`}>
                  {q.difficulty}
                </span>
                {q.passed_ever && (
                  <Badge variant="green"><CheckCircle2 className="h-3 w-3" /> Passed ({q.best_percentage}%)</Badge>
                )}
              </div>
              <h2 className="text-base font-bold text-navy-900 leading-snug">{q.title}</h2>
              <p className="mt-2 text-sm text-slate-600 flex-1 leading-relaxed">{q.description}</p>
              <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1"><HelpCircle className="h-3.5 w-3.5" /> {q.question_count} questions</span>
                <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {q.time_limit_minutes} min</span>
              </div>
              <Button className="mt-4 w-full" onClick={() => startQuiz(q.slug)}>
                {q.attempts > 0 ? 'Retry Quiz' : 'Start Quiz'} <ArrowRight className="h-4 w-4" />
              </Button>
            </Card>
          ))}
        </div>
      )}

      {/* Previous Attempt History */}
      {user && attempts.length > 0 && (
        <Card className="p-6">
          <h2 className="text-base font-bold text-navy-900 mb-4 flex items-center gap-2">
            <History className="h-4 w-4 text-royal-600" /> Your Previous Quiz Attempts
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4">Quiz</th>
                  <th className="py-2.5 pr-4">Score</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Time</th>
                  <th className="py-2.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts.map((a) => (
                  <tr key={a.id}>
                    <td className="py-3 pr-4 font-medium text-navy-900">{a.quiz_title}</td>
                    <td className="py-3 pr-4 font-semibold">{a.score}/{a.total_questions} ({a.percentage}%)</td>
                    <td className="py-3 pr-4">
                      <Badge variant={a.passed ? 'green' : 'amber'}>{a.passed ? 'Passed' : 'Retry'}</Badge>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{formatMinutes(a.time_taken_seconds)}</td>
                    <td className="py-3 text-slate-500">{formatDate(a.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
