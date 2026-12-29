import { useEffect, useState } from 'react';
import { AlertTriangle, ChevronDown, Scale, ShieldAlert, CheckCircle2, Info } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Card, Badge, Select, Skeleton } from '../components/ui';

export function PracticalExamplesPage() {
  const [examples, setExamples] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');
  const [risk, setRisk] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (category !== 'all') qs.set('category', category);
    if (risk !== 'all') qs.set('risk', risk);
    apiFetch(`/learning/examples?${qs.toString()}`)
      .then((res) => {
        setExamples(res.data || []);
        if (res.data?.[0] && !expandedId) setExpandedId(res.data[0].id);
      })
      .finally(() => setLoading(false));
  }, [category, risk]);

  const categories = Array.from(new Set([
    'Subscription Agreements',
    'E-commerce Legal Awareness',
    'Privacy Policies',
    'Cookie Policies',
    'Refund and Cancellation Policies',
    'Terms of Service',
    'Online Payment Terms',
    'Dispute Resolution',
    'Intellectual Property',
  ]));

  const riskBadge = (level: string) =>
    level === 'high' ? 'red' : level === 'medium' ? 'amber' : 'green';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Badge variant="blue" className="mb-2">10 Real-World Scenarios</Badge>
        <h1 className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">Practical Examples Module</h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
          Every scenario unpacks a fictional online agreement clause into plain English, user impact, awareness checks, and lawful next steps.
        </p>
      </div>

      {/* Filters */}
      <Card className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Topic Category</label>
          <Select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All Scenarios</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Risk Level</label>
          <Select value={risk} onChange={(e) => setRisk(e.target.value)}>
            <option value="all">All Risk Levels</option>
            <option value="high">High Risk</option>
            <option value="medium">Medium Risk</option>
            <option value="low">Low Risk</option>
          </Select>
        </div>
      </Card>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}
        </div>
      ) : (
        <div className="space-y-4">
          {examples.map((ex) => {
            const isOpen = expandedId === ex.id;
            return (
              <Card key={ex.id} className="overflow-hidden">
                <button
                  onClick={() => setExpandedId(isOpen ? null : ex.id)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <Badge variant="default">{ex.category_name}</Badge>
                      <Badge variant={riskBadge(ex.risk_level) as any} className="capitalize">
                        {ex.risk_level} Risk
                      </Badge>
                      <span className="text-[11px] text-slate-400">{ex.source_label}</span>
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-navy-900">{ex.title}</h2>
                  </div>
                  <ChevronDown className={`h-5 w-5 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>

                {isOpen && (
                  <div className="border-t border-slate-100 p-5 sm:p-6 space-y-5 bg-slate-50/40 animate-fade-in">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5">
                        <Info className="h-3.5 w-3.5 text-royal-600" /> 1. Situation
                      </h3>
                      <p className="text-sm text-slate-700 leading-relaxed">{ex.situation}</p>
                    </div>

                    <div className="rounded-xl border-l-4 border-navy-900 bg-white p-4 shadow-xs">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">2. Relevant Agreement Clause</h3>
                      <p className="text-sm font-medium italic text-navy-900 leading-relaxed">{ex.clause_text}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-royal-800 mb-1">3. Meaning in Simple Language</h3>
                        <p className="text-sm text-navy-900 leading-relaxed">{ex.simple_meaning}</p>
                      </div>
                      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900 mb-1 flex items-center gap-1">
                          <AlertTriangle className="h-3.5 w-3.5" /> 4. Potential User Impact
                        </h3>
                        <p className="text-sm text-amber-950 leading-relaxed">{ex.user_impact}</p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-1 flex items-center gap-1">
                        <ShieldAlert className="h-3.5 w-3.5 text-royal-600" /> 5. Consumer Awareness Considerations
                      </h3>
                      <p className="text-sm text-slate-700 leading-relaxed">{ex.awareness_considerations}</p>
                    </div>

                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900 mb-1 flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> 6. Possible Lawful Next Steps
                      </h3>
                      <p className="text-sm text-emerald-950 leading-relaxed">{ex.lawful_next_steps}</p>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-2">
        <Scale className="h-3.5 w-3.5 text-royal-600 shrink-0" />
        All scenarios above are fictional educational illustrations designed for awareness—no real court judgments are fabricated.
      </p>
    </div>
  );
}
