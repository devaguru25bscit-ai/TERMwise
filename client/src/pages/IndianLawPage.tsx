import { useEffect, useState } from 'react';
import { Scale, ExternalLink, CheckCircle2, AlertCircle, Calendar, ShieldCheck, BookOpen } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Card, Badge, Alert, Skeleton } from '../components/ui';
import { formatDate } from '../lib/utils';

export function IndianLawPage() {
  const [refs, setRefs] = useState<any[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/learning/legal-references')
      .then((res) => {
        const data = res.data || [];
        setRefs(data);
        if (data[0]) setSelectedSlug(data[0].slug);
      })
      .finally(() => setLoading(false));
  }, []);

  const active = refs.find((r) => r.slug === selectedSlug) || refs[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Badge variant="navy" className="mb-2">India Focus • Verified Official Sources</Badge>
        <h1 className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">Indian Legal Awareness Module</h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">
          Understand how Indian statutes protect users in digital agreements, data privacy, e-commerce, and online grievance redressal—with verified commencement status and official government links.
        </p>
      </div>

      <Alert variant="warning" title="Educational Awareness Notice (Not Legal Advice)">
        Content on this page explains general statutory principles verified from official Government of India portals (MeitY, PIB, India Code, Department of Consumer Affairs). For legal advice tailored to a specific dispute, consult a qualified advocate.
      </Alert>

      {loading ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar list */}
          <aside className="lg:col-span-4 space-y-2">
            {refs.map((ref) => {
              const isSelected = active?.slug === ref.slug;
              return (
                <button
                  key={ref.id}
                  onClick={() => setSelectedSlug(ref.slug)}
                  className={`w-full text-left rounded-xl border p-4 transition ${
                    isSelected
                      ? 'bg-navy-900 border-navy-900 text-white shadow-sm'
                      : 'bg-white border-slate-200 text-navy-900 hover:border-royal-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className={`text-[11px] font-bold uppercase tracking-wider ${isSelected ? 'text-blue-300' : 'text-royal-600'}`}>
                      {ref.short_code}
                    </span>
                    <span className={`text-[10px] ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>
                      {ref.year_enacted}
                    </span>
                  </div>
                  <p className="text-sm font-semibold leading-snug">{ref.act_name}</p>
                </button>
              );
            })}
          </aside>

          {/* Active Law Detail */}
          {active && (
            <Card className="lg:col-span-8 p-6 sm:p-8 space-y-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <Badge variant="blue">{active.jurisdiction}</Badge>
                  <Badge variant="green">
                    <ShieldCheck className="h-3 w-3" /> Verified {formatDate(active.last_verified_date)}
                  </Badge>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-navy-900 leading-tight">{active.act_name}</h2>
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
                  <Calendar className="h-3.5 w-3.5" /> Status: {active.commencement_status}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-royal-600" /> Simple Explanation
                </h3>
                <p className="text-sm sm:text-[15px] text-slate-700 leading-7">{active.simple_explanation}</p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Important Provisions</h3>
                <ul className="space-y-2 text-sm text-slate-700">
                  {active.important_provisions.map((p: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 rounded-lg bg-slate-50 border border-slate-200/70 px-3.5 py-2.5">
                      <Scale className="h-4 w-4 text-royal-600 shrink-0 mt-0.5" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {active.practical_examples?.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Practical Examples</h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
                    {active.practical_examples.map((ex: string, i: number) => <li key={i}>{ex}</li>)}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900 mb-2 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Your Rights
                  </h3>
                  <ul className="space-y-1.5 text-xs text-emerald-950 list-disc pl-4 leading-relaxed">
                    {(active.rights_responsibilities?.rights || []).map((r: string, i: number) => <li key={i}>{r}</li>)}
                  </ul>
                </div>
                <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-royal-800 mb-2 flex items-center gap-1">
                    <AlertCircle className="h-3.5 w-3.5" /> Responsibilities
                  </h3>
                  <ul className="space-y-1.5 text-xs text-navy-900 list-disc pl-4 leading-relaxed">
                    {(active.rights_responsibilities?.responsibilities || []).map((r: string, i: number) => <li key={i}>{r}</li>)}
                  </ul>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Possible Lawful Next Steps</h3>
                <ol className="list-decimal pl-5 space-y-1 text-sm text-slate-700">
                  {active.lawful_next_steps.map((s: string, i: number) => <li key={i}>{s}</li>)}
                </ol>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-xs text-slate-500">
                <span>Source: <strong className="text-slate-700">{active.source_authority}</strong></span>
                <a
                  href={active.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-royal-600 hover:underline"
                >
                  Official Government Portal <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
