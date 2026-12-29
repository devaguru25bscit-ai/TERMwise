import React, { useState } from 'react';
import { Scale, Send } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Button, Card, Input, Textarea, Select, Alert, Badge } from '../components/ui';

export function StaticLegalPage({ type }: { type: 'privacy' | 'terms' | 'disclaimer' }) {
  const content = {
    privacy: {
      title: 'Termwise Privacy Policy',
      updated: 'December 29, 2026',
      sections: [
        { h: '1. What Information We Collect', p: 'When you register, Termwise collects your name, email address, institution (optional), and learning progress (notes completed, quiz attempts, flashcards reviewed, and saved bookmarks).' },
        { h: '2. How Your Data Is Protected', p: 'Passwords are never stored in plaintext; they are hashed with scrypt and unique random salts. Sessions use HttpOnly cookies and parameterized SQL queries prevent injection.' },
        { h: '3. Data Minimization & User Control', p: 'We do not sell personal data or run third-party advertising trackers. You may edit your profile, remove bookmarks, or delete your account anytime.' },
      ],
    },
    terms: {
      title: 'Termwise Terms of Use',
      updated: 'December 29, 2026',
      sections: [
        { h: '1. Educational Purpose', p: 'Termwise is designed for digital legal literacy, academic study, and consumer awareness.' },
        { h: '2. Acceptable Use', p: 'Users agree not to misuse API endpoints, impersonate others, upload malicious content, or attempt unauthorized access to private user data or administrative endpoints.' },
        { h: '3. Fictional Examples', p: 'Practical scenarios and quiz cases use fictional companies and educational illustrations. Real statutory explanations link to official government repositories.' },
      ],
    },
    disclaimer: {
      title: 'Educational Legal Disclaimer',
      updated: 'December 29, 2026',
      sections: [
        { h: 'No Lawyer-Client Relationship', p: 'Information presented on Termwise—including notes, practical examples, flashcards, and Indian legal summaries—is provided strictly for general educational awareness and does not constitute personalized legal advice.' },
        { h: 'Verify Current Law', p: 'While references are reviewed against official portals (MeitY, PIB, India Code, Dept. of Consumer Affairs), laws and commencement notifications evolve. Always consult official notifications or a qualified advocate before taking legal action.' },
      ],
    },
  }[type];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Card className="p-8 space-y-6">
        <div>
          <Badge variant="blue" className="mb-2"><Scale className="h-3 w-3" /> Last Verified {content.updated}</Badge>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900">{content.title}</h1>
        </div>
        {content.sections.map((s) => (
          <div key={s.h}>
            <h2 className="text-base font-bold text-navy-900 mb-1.5">{s.h}</h2>
            <p className="text-sm text-slate-700 leading-relaxed">{s.p}</p>
          </div>
        ))}
      </Card>
    </div>
  );
}

export function ContactPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: user?.full_name || '',
    email: user?.email || '',
    category: 'suggestion',
    subject: '',
    message: '',
  });
  const [status, setStatus] = useState<{ type: 'success' | 'danger'; text: string } | null>(null);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setStatus(null);
    try {
      const res = await apiFetch('/dashboard/feedback', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setStatus({ type: 'success', text: res.message });
      setForm({ ...form, subject: '', message: '' });
    } catch (err: any) {
      setStatus({ type: 'danger', text: err.message });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Card className="p-6 sm:p-8 space-y-5">
        <div>
          <Badge variant="blue" className="mb-2">We Read Every Submission</Badge>
          <h1 className="text-2xl font-bold text-navy-900">Contact & Feedback</h1>
          <p className="mt-1 text-sm text-slate-600">Suggest a new legal topic, flag a policy update, or share platform feedback.</p>
        </div>
        {status && <Alert variant={status.type}>{status.text}</Alert>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name</label>
              <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="suggestion">Topic Suggestion</option>
                <option value="content">Educational Content</option>
                <option value="legal_update">Legal Update Notice</option>
                <option value="bug">Bug Report</option>
                <option value="general">General Inquiry</option>
              </Select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
              <Input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Brief subject" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Message</label>
            <Textarea required rows={5} minLength={10} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Tell us how we can improve Termwise..." />
          </div>
          <Button type="submit" disabled={sending} size="lg">
            <Send className="h-4 w-4" /> {sending ? 'Sending...' : 'Send Feedback'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
