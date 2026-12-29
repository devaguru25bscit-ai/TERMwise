import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen, CheckCircle2, Bookmark, Flame, Clock, ArrowRight,
  HelpCircle, Layers, FileCheck, Scale, Trophy, TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  LineChart, Line,
} from 'recharts';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Button, Card, Badge, ProgressBar, Skeleton } from '../components/ui';
import { formatDate, formatMinutes, difficultyBadgeStyle } from '../lib/utils';

export function StudentDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/dashboard/student')
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <Skeleton className="h-12 w-72" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-slate-600">Unable to load dashboard right now. Please refresh.</p>
      </div>
    );
  }

  const { summary, continueLearning, recommendedTopics, recentActivity, weeklyActivity, quizTrend } = data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-7">
      {/* Header Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-royal-600 mb-1">Student Dashboard</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">
            Welcome back, {user?.full_name?.split(' ')[0] || 'Learner'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {user?.learning_goal || 'Continue building practical digital legal literacy.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="amber" className="py-1 px-3 text-xs">
            <Flame className="h-3.5 w-3.5 text-amber-600" /> {summary.streakDays} Day Streak
          </Badge>
          <Badge variant="blue" className="py-1 px-3 text-xs">
            <Clock className="h-3.5 w-3.5" /> {summary.totalStudyMinutes} min studied
          </Badge>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wide">Notes Studied</span>
            <BookOpen className="h-4 w-4 text-royal-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-navy-900">
            {summary.notesCompleted}<span className="text-base font-medium text-slate-400">/{summary.totalPublishedNotes}</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">{summary.notesOpened} opened total</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wide">Quizzes Passed</span>
            <Trophy className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-navy-900">
            {summary.completedQuizzes}<span className="text-base font-medium text-slate-400">/{summary.totalQuizzes}</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">Avg score: {summary.avgQuizScore}% ({summary.quizAttemptsCount} attempts)</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wide">Saved Notes</span>
            <Bookmark className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-navy-900">{summary.savedNotes}</p>
          <Link to="/bookmarks" className="text-xs font-medium text-royal-600 hover:underline mt-1 inline-block">
            Manage collections →
          </Link>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wide">Overall Progress</span>
            <TrendingUp className="h-4 w-4 text-royal-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-navy-900">{summary.progressPercentage}%</p>
          <ProgressBar value={summary.progressPercentage} className="mt-2.5" />
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-navy-900">Weekly Learning Activity</h2>
              <p className="text-xs text-slate-500">Study minutes recorded over the last 7 days</p>
            </div>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyActivity} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, borderColor: '#cbd5e1', fontSize: 12 }}
                  formatter={(val: any) => [`${val} min`, 'Study Time']}
                />
                <Bar dataKey="minutes" fill="#1d4ed8" radius={[6, 6, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5 p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-bold text-navy-900">Mastery Breakdown</h2>
            <p className="text-xs text-slate-500">Live progress across every learning module</p>
          </div>
          <div className="space-y-4 flex-1">
            {[
              { label: 'Educational Notes', done: summary.notesCompleted, total: summary.totalPublishedNotes },
              { label: 'Quizzes Passed', done: summary.completedQuizzes, total: summary.totalQuizzes },
              { label: 'Flashcards Learned', done: summary.flashcardsLearned, total: summary.totalFlashcards },
              { label: 'Practice Activities', done: summary.practiceDone, total: summary.totalPractice },
            ].map((item) => {
              const pct = item.total ? Math.round((item.done / item.total) * 100) : 0;
              return (
                <div key={item.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-slate-700">{item.label}</span>
                    <span className="font-semibold text-navy-900">{item.done}/{item.total} ({pct}%)</span>
                  </div>
                  <ProgressBar value={pct} />
                </div>
              );
            })}
          </div>

          {quizTrend?.length > 1 && (
            <div className="mt-4 pt-3 border-t border-slate-100">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">Recent Quiz Trend</p>
              <div className="h-24 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={quizTrend}>
                    <XAxis dataKey="date" hide />
                    <YAxis domain={[0, 100]} hide />
                    <Tooltip formatter={(val: any) => [`${val}%`, 'Score']} />
                    <Line type="monotone" dataKey="percentage" stroke="#1d4ed8" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Continue Learning + Recommended + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-5">
          {/* Continue Learning */}
          <Card className="p-5">
            <h2 className="text-base font-bold text-navy-900 mb-3">Continue Learning</h2>
            {continueLearning.length === 0 ? (
              <p className="text-sm text-slate-600">
                No in-progress notes right now. <Link to="/notes" className="text-royal-600 font-semibold hover:underline">Pick your next topic →</Link>
              </p>
            ) : (
              <div className="space-y-3">
                {continueLearning.map((item: any) => (
                  <Link
                    key={item.id}
                    to={`/notes/${item.slug}`}
                    className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-3.5 hover:border-royal-300 hover:bg-blue-50/40 transition"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-royal-600">{item.category_name}</p>
                      <p className="text-sm font-semibold text-navy-900 truncate">{item.title}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <ProgressBar value={item.progress_percent} className="max-w-[180px]" />
                        <span className="text-xs text-slate-500">{item.progress_percent}%</span>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-royal-600 shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </Card>

          {/* Recommended Topics */}
          <Card className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-navy-900">Recommended Next Notes</h2>
              <Link to="/notes" className="text-xs font-semibold text-royal-600 hover:underline">See all</Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {recommendedTopics.map((topic: any) => (
                <Link
                  key={topic.id}
                  to={`/notes/${topic.slug}`}
                  className="rounded-xl border border-slate-200 p-3.5 hover:border-royal-300 transition flex flex-col"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[11px] font-medium text-slate-500 truncate">{topic.category_name}</span>
                    <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize ${difficultyBadgeStyle(topic.difficulty)}`}>
                      {topic.difficulty}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-navy-900 line-clamp-2">{topic.title}</p>
                </Link>
              ))}
            </div>
          </Card>
        </div>

        {/* Right column: Recent Activity + Quick Nav */}
        <div className="lg:col-span-5 space-y-5">
          <Card className="p-5">
            <h2 className="text-base font-bold text-navy-900 mb-3">Quick Navigation</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { label: 'Notes Library', to: '/notes', icon: BookOpen },
                { label: 'Take a Quiz', to: '/quizzes', icon: HelpCircle },
                { label: 'Flashcards', to: '/flashcards', icon: Layers },
                { label: 'Practice Labs', to: '/activities', icon: FileCheck },
                { label: 'Saved Notes', to: '/bookmarks', icon: Bookmark },
                { label: 'Indian Law', to: '/indian-law', icon: Scale },
              ].map((q) => {
                const Icon = q.icon;
                return (
                  <Link
                    key={q.to}
                    to={q.to}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-navy-900 hover:bg-blue-50 hover:border-royal-200 hover:text-royal-700 transition"
                  >
                    <Icon className="h-4 w-4 text-royal-600 shrink-0" />
                    <span>{q.label}</span>
                  </Link>
                );
              })}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-base font-bold text-navy-900 mb-3">Recent Learning Activity</h2>
            {recentActivity.length === 0 ? (
              <p className="text-sm text-slate-500">Your activity timeline will appear here as you read notes and take quizzes.</p>
            ) : (
              <ul className="space-y-3">
                {recentActivity.map((act: any) => (
                  <li key={act.id} className="flex items-start gap-2.5 text-xs">
                    <CheckCircle2 className="h-4 w-4 text-royal-600 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-navy-900 leading-snug">{act.title}</p>
                      <p className="text-slate-400 mt-0.5">
                        {formatDate(act.created_at)} • {formatMinutes(act.duration_seconds)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
