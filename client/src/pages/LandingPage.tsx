import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, ArrowRight, BookOpen, HelpCircle, Layers, Shield, CheckCircle2,
  Sparkles, Scale, ChevronDown, Clock, Award, FileCheck, Users,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Button, Card, Badge } from '../components/ui';
import { CategoryIcon } from '../components/CategoryIcon';

const HOW_IT_WORKS = [
  { step: '01', title: 'Search or Pick a Topic', desc: 'Explore 15 curated categories covering everyday apps, shopping, subscriptions, privacy, and Indian digital laws.', icon: Search },
  { step: '02', title: 'Read Plain-Language Notes', desc: 'Each guide translates dense clauses into clear objectives, legal terms, real-life scenarios, and actionable checklists.', icon: BookOpen },
  { step: '03', title: 'Practice with Cases & Labs', desc: 'Audit fictional checkout flows, flip terminology flashcards, and take 105+ scenario-based quiz questions.', icon: Layers },
  { step: '04', title: 'Track Mastery & Save Notes', desc: 'Bookmark guides into personal collections, monitor weekly streaks, and earn higher confidence scores.', icon: Award },
];

const BENEFITS = [
  { title: 'Plain Language, Legal Accuracy', desc: 'Beginner-friendly explanations grounded in verified statutory references without confusing jargon.', icon: Scale },
  { title: 'Spot Traps Before Paying', desc: 'Recognize auto-renewals, drip pricing, basket sneaking, and hidden arbitration clauses in seconds.', icon: Shield },
  { title: 'Actionable Indian Law Context', desc: 'Covers IT Act 2000, DPDP Act 2023, DPDP Rules 2025, CPA 2019, and Dark Patterns Guidelines.', icon: FileCheck },
  { title: 'Built for Academic & Everyday Use', desc: 'Print/PDF study notes, personal bookmark collections, and structured progress analytics.', icon: Users },
];

// Clearly identified sample testimonials as requested
const SAMPLE_TESTIMONIALS = [
  { name: 'Priya Menon', role: 'Sample Student Profile • B.A. Law & Policy', quote: 'I finally understood the difference between clickwrap and browsewrap—and spotted a sneaky annual renewal before confirming a free trial.' },
  { name: 'Rohan Kulkarni', role: 'Sample Student Profile • B.Tech Computer Science', quote: 'The Dark Patterns examples and DPDP Rules 2025 timeline turned dense government notifications into clear, exam-ready knowledge.' },
  { name: 'Neha Verma', role: 'Sample Student Profile • Commerce Undergraduate', quote: 'Flashcards and the practice agreement labs made legal terminology surprisingly quick to remember during revision week.' },
];

const FAQS = [
  { q: 'Is Termwise free to use for students?', a: 'Yes. All educational notes, practical examples, flashcards, practice activities, Indian legal references, and quizzes are freely accessible for academic learning and consumer awareness.' },
  { q: 'Does Termwise provide personalized legal advice?', a: 'No. Termwise is strictly an educational legal awareness platform. Content helps you understand common clauses and lawful escalation steps; for specific disputes or high-stakes contracts, consult a qualified advocate.' },
  { q: 'How current is the Indian legal awareness section?', a: 'Our legal references are verified against official government sources (MeitY, PIB, Dept. of Consumer Affairs, India Code) including the DPDP Rules, 2025 phased commencement schedule notified on November 14, 2025. Each page displays its last verified date.' },
  { q: 'Do I need an account to browse notes?', a: 'You can browse notes, examples, flashcards, and Indian legal references openly. Creating a free account unlocks progress tracking, quiz history, saved bookmarks, custom collections, and personalized dashboard analytics.' },
];

export function LandingPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [stats, setStats] = useState<any>({ categories: 15, notes: 15, questions: 105, examples: 10, flashcards: 20, legalRefs: 7 });
  const [categories, setCategories] = useState<any[]>([]);
  const [featuredNotes, setFeaturedNotes] = useState<any[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    Promise.all([
      apiFetch('/dashboard/public-stats').catch(() => null),
      apiFetch('/notes/categories').catch(() => null),
      apiFetch('/notes?limit=6&sort=popular').catch(() => null),
    ]).then(([s, c, n]) => {
      if (s?.data) setStats(s.data);
      if (c?.data) setCategories(c.data.slice(0, 9));
      if (n?.data) setFeaturedNotes(n.data.slice(0, 6));
    });
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(query.trim() ? `/notes?q=${encodeURIComponent(query.trim())}` : '/notes');
  };

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <Badge className="mb-5 bg-blue-500/15 text-blue-200 border-blue-400/30">
              <Sparkles className="h-3.5 w-3.5" /> Interactive Digital Legal Literacy Platform
            </Badge>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
              Understand Online Terms & Conditions <span className="text-blue-400">Before You Click Agree</span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed">
              Termwise turns complicated privacy policies, digital contracts, subscriptions, and Indian consumer laws
              into simple notes, practical examples, interactive quizzes, and guided practice labs.
            </p>

            {/* 2. Main Search Bar */}
            <form onSubmit={handleSearch} className="mt-8 mx-auto max-w-2xl">
              <div className="flex flex-col sm:flex-row gap-2 rounded-2xl bg-white p-2 shadow-elevated">
                <div className="relative flex-1 flex items-center">
                  <Search className="h-5 w-5 text-slate-400 ml-3 shrink-0" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search notes, e.g., auto-renewal, DPDP Act, cookies, refunds..."
                    className="w-full bg-transparent px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    aria-label="Search educational notes"
                  />
                </div>
                <Button type="submit" size="lg" className="sm:w-auto w-full">
                  Search Notes <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
              <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs text-slate-400">
                <span>Popular:</span>
                {['dark patterns', 'DPDP Rules 2025', 'subscription', 'privacy policy', 'refund'].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => navigate(`/notes?q=${encodeURIComponent(term)}`)}
                    className="rounded-full bg-white/10 px-2.5 py-0.5 text-slate-200 hover:bg-white/20 transition"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </form>

            {/* CTAs */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to="/register">
                <Button variant="primary" size="lg">Create Free Student Account</Button>
              </Link>
              <Link to="/notes">
                <Button variant="outline" size="lg" className="border-slate-600 bg-transparent text-white hover:bg-white/10 hover:text-white">
                  Explore Notes Library
                </Button>
              </Link>
            </div>
          </div>

          {/* Live Platform Stats Strip */}
          <div className="mt-14 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 max-w-5xl mx-auto">
            {[
              { label: 'Categories', value: stats.categories },
              { label: 'Study Notes', value: stats.notes },
              { label: 'Quiz Questions', value: `${stats.questions}+` },
              { label: 'Real Scenarios', value: stats.examples },
              { label: 'Flashcards', value: stats.flashcards },
              { label: 'Indian Laws', value: stats.legalRefs },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-center backdrop-blur-xs">
                <div className="text-2xl font-bold text-white">{item.value}</div>
                <div className="text-xs text-slate-300 mt-0.5">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Explore Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <Badge variant="blue" className="mb-2">15 Structured Categories</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">Explore Legal Awareness Topics</h2>
            <p className="mt-1.5 text-sm text-slate-600">Every category delivers beginner-friendly clarity backed by verified references.</p>
          </div>
          <Link to="/notes" className="inline-flex items-center gap-1.5 text-sm font-semibold text-royal-600 hover:text-royal-700">
            View all 15 categories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/notes?category=${encodeURIComponent(cat.slug)}`}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-card hover:border-royal-200 hover:shadow-elevated transition-all"
            >
              <div className="flex items-start gap-3.5">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: cat.color || '#1d4ed8' }}
                >
                  <CategoryIcon name={cat.icon} className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-navy-900 group-hover:text-royal-600 transition leading-snug">
                    {cat.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 line-clamp-2 leading-relaxed">{cat.description}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Featured Learning Resources */}
      <section className="bg-white border-y border-slate-200/80 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <Badge variant="default" className="mb-2">Most Studied</Badge>
              <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">Featured Educational Notes</h2>
            </div>
            <Link to="/notes" className="inline-flex items-center gap-1.5 text-sm font-semibold text-royal-600 hover:text-royal-700">
              Browse complete library <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredNotes.map((note) => (
              <Card key={note.id} className="flex flex-col p-5 hover:shadow-elevated transition-shadow">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Badge variant="blue" className="truncate max-w-[68%]">{note.category_name}</Badge>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" /> {note.reading_time_minutes} min
                  </span>
                </div>
                <h3 className="text-base font-bold text-navy-900 leading-snug">{note.title}</h3>
                <p className="mt-2 text-sm text-slate-600 line-clamp-3 flex-1 leading-relaxed">{note.summary}</p>
                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-medium capitalize text-slate-500">{note.difficulty} level</span>
                  <Link
                    to={`/notes/${note.slug}`}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-royal-600 hover:text-royal-700"
                  >
                    Read Note <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 5. How Termwise Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge variant="blue" className="mb-2">Structured Learning Flow</Badge>
          <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">How Termwise Works</h2>
          <p className="mt-2 text-sm text-slate-600">Move from passive "I Agree" clicking to confident digital awareness in four simple steps.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step} className="p-6 relative">
                <span className="text-xs font-bold text-royal-600 bg-blue-50 rounded-md px-2 py-1">{item.step}</span>
                <div className="mt-4 flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-navy-900">{item.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 6. Interactive Features Showcase */}
      <section className="bg-navy-900 text-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <Badge className="mb-3 bg-blue-500/20 text-blue-200 border-blue-400/30">Hands-On Learning Tools</Badge>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Practice Reading Real-Style Clauses Actively</h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                Reading alone isn’t enough. Termwise builds active legal intuition through interactive labs,
                scored quizzes with instant explanations, flip flashcards, and Indian statutory awareness guides.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-slate-200">
                {[
                  '105+ original MCQ, True/False, and Scenario quiz questions',
                  '20 interactive flip flashcards with Learned & Review tracking',
                  '7 clause-analysis practice activities with hints and grading',
                  '10 practical examples exposing auto-renewals, dark patterns & drip pricing',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { title: 'Interactive Quizzes', desc: 'Timed topic quizzes with instant feedback and attempt history.', to: '/quizzes', icon: HelpCircle },
                { title: 'Legal Flashcards', desc: '3D flip cards with shuffle, progress tracking, and revision mode.', to: '/flashcards', icon: Layers },
                { title: 'Practice Labs', desc: 'Spot hidden subscription traps and unfair terms inside sample text.', to: '/activities', icon: FileCheck },
                { title: 'Indian Law Module', desc: 'IT Act, DPDP Act/Rules 2025, CPA 2019 & official grievance portals.', to: '/indian-law', icon: Scale },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <Link
                    key={card.to}
                    to={card.to}
                    className="rounded-2xl border border-white/15 bg-white/5 p-5 hover:bg-white/10 transition group"
                  >
                    <Icon className="h-6 w-6 text-blue-400 mb-3" />
                    <h3 className="text-base font-semibold text-white group-hover:text-blue-200">{card.title}</h3>
                    <p className="mt-1 text-xs text-slate-300 leading-relaxed">{card.desc}</p>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Learning Benefits */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">Why Students & Consumers Choose Termwise</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {BENEFITS.map((b) => {
            const Icon = b.icon;
            return (
              <Card key={b.title} className="p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-royal-600 mb-3">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold text-navy-900">{b.title}</h3>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{b.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 8. Sample Testimonials */}
      <section className="bg-slate-100/80 border-y border-slate-200 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="amber" className="mb-2">Illustrative Sample Feedback</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">How Learners Benefit</h2>
            <p className="mt-1.5 text-xs text-slate-500">Note: The profiles below are clearly labeled sample academic illustrations.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {SAMPLE_TESTIMONIALS.map((t) => (
              <Card key={t.name} className="p-6 flex flex-col justify-between">
                <p className="text-sm text-slate-700 leading-relaxed italic">“{t.quote}”</p>
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <p className="text-sm font-semibold text-navy-900">{t.name}</p>
                  <p className="text-xs text-slate-500">{t.role}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FAQs */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">Frequently Asked Questions</h2>
        </div>
        <div className="space-y-3">
          {FAQS.map((faq, idx) => (
            <Card key={faq.q} className="overflow-hidden">
              <button
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-navy-900 hover:bg-slate-50"
              >
                <span>{faq.q}</span>
                <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
              </button>
              {openFaq === idx && (
                <div className="border-t border-slate-100 px-5 py-3.5 text-sm text-slate-600 leading-relaxed">
                  {faq.a}
                </div>
              )}
            </Card>
          ))}
        </div>

        {/* Bottom CTA */}
        <Card className="mt-12 bg-navy-900 border-navy-800 p-8 text-center text-white">
          <h3 className="text-xl font-bold">Ready to Build Real Digital Legal Confidence?</h3>
          <p className="mt-2 text-sm text-slate-300">Start reading plain-language notes, saving bookmarks, and tracking quiz scores today.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/register"><Button variant="primary" size="lg">Register Free</Button></Link>
            <Link to="/login"><Button variant="outline" size="lg" className="border-slate-600 bg-transparent text-white hover:bg-white/10 hover:text-white">Log In</Button></Link>
          </div>
        </Card>
      </section>
    </div>
  );
}
