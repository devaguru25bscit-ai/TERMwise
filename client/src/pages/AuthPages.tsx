import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Scale, Lock, Mail, User, GraduationCap, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiFetch } from '../lib/api';
import { Button, Card, Input, Select, Alert } from '../components/ui';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as any)?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.full_name}!`, 'success');
      navigate(user.role === 'admin' && redirectTo === '/dashboard' ? '/admin' : redirectTo, { replace: true });
    } catch (err: any) {
      setError(err.message || 'Invalid credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="text-center mb-7">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-white">
          <Scale className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-navy-900">Sign In to Termwise</h1>
        <p className="mt-1 text-sm text-slate-600">Access your dashboard, saved notes, and quiz progress.</p>
      </div>

      <Card className="p-6">
        {error && <Alert variant="danger" className="mb-4">{error}</Alert>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@university.edu" className="pl-9" />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700">Password</label>
              <Link to="/forgot-password" className="text-xs font-medium text-royal-600 hover:underline">Forgot password?</Link>
            </div>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="pl-9" />
            </div>
          </div>
          <Button type="submit" disabled={submitting} className="w-full" size="lg">
            {submitting ? 'Signing In...' : 'Sign In'} <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <div className="mt-5 rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 space-y-1.5">
          <p className="font-semibold text-navy-900">Academic Demo Accounts (click to fill):</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => { setEmail('student@termwise.edu'); setPassword('Student@Termwise2026!'); }}
              className="rounded-md bg-white border border-slate-200 px-2.5 py-1 hover:border-royal-400 font-medium text-slate-700"
            >
              Student Demo
            </button>
            <button
              type="button"
              onClick={() => { setEmail('admin@termwise.edu'); setPassword('Admin@Termwise2026!'); }}
              className="rounded-md bg-white border border-slate-200 px-2.5 py-1 hover:border-royal-400 font-medium text-slate-700"
            >
              Admin Demo
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-slate-600">
          New to Termwise?{' '}
          <Link to="/register" className="font-semibold text-royal-600 hover:underline">Create an account</Link>
        </p>
      </Card>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [institution, setInstitution] = useState('');
  const [preferredLevel, setPreferredLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [error, setError] = useState('');
  const [verifyToken, setVerifyToken] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await register({ fullName, email, password, institution, preferredLevel });
      showToast('Account created! Welcome to Termwise.', 'success');
      if (res.verificationPreviewToken) {
        setVerifyToken(res.verificationPreviewToken);
      } else {
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (verifyToken) {
    return (
      <div className="mx-auto max-w-md px-4 py-14">
        <Card className="p-6 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-navy-900">Account Created!</h1>
          <p className="text-sm text-slate-600">
            In production, an email verification link is sent via SMTP. In this local environment, you can verify your email instantly below:
          </p>
          <div className="flex flex-col gap-2">
            <Link to={`/verify-email?token=${encodeURIComponent(verifyToken)}`}>
              <Button className="w-full">Verify Email Now</Button>
            </Link>
            <Link to="/dashboard">
              <Button variant="outline" className="w-full">Continue to Dashboard</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="text-center mb-7">
        <h1 className="text-2xl font-bold text-navy-900">Create Your Student Account</h1>
        <p className="mt-1 text-sm text-slate-600">Track reading progress, quizzes, bookmarks, and study streaks.</p>
      </div>
      <Card className="p-6">
        {error && <Alert variant="danger" className="mb-4">{error}</Alert>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
            <div className="relative">
              <User className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Aarav Sharma" className="pl-9" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="student@college.edu" className="pl-9" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 8 chars, letters & numbers" className="pl-9" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">School / College (Optional)</label>
            <div className="relative">
              <GraduationCap className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <Input value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="Your institution" className="pl-9" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Preferred Starting Level</label>
            <Select value={preferredLevel} onChange={(e) => setPreferredLevel(e.target.value as any)}>
              <option value="beginner">Beginner — Plain-language essentials</option>
              <option value="intermediate">Intermediate — Laws & practical clauses</option>
              <option value="advanced">Advanced — Arbitration & legal remedies</option>
            </Select>
          </div>
          <Button type="submit" disabled={submitting} className="w-full" size="lg">
            {submitting ? 'Creating Account...' : 'Create Free Account'}
          </Button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-600">
          Already registered? <Link to="/login" className="font-semibold text-royal-600 hover:underline">Log in</Link>
        </p>
      </Card>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [previewToken, setPreviewToken] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{ resetPreviewToken?: string } | null>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMsg(res.message);
      if (res.data?.resetPreviewToken) setPreviewToken(res.data.resetPreviewToken);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <Card className="p-6 space-y-4">
        <h1 className="text-xl font-bold text-navy-900">Reset Your Password</h1>
        <p className="text-sm text-slate-600">Enter your registered email address to request a password reset token.</p>
        {msg && (
          <Alert variant="success">
            {msg}
            {previewToken && (
              <div className="mt-2">
                <Link to={`/reset-password?token=${encodeURIComponent(previewToken)}`} className="font-semibold underline text-emerald-800">
                  Open Local Reset Link
                </Link>
              </div>
            )}
          </Alert>
        )}
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@university.edu" />
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Sending...' : 'Request Reset Link'}
          </Button>
        </form>
        <p className="text-center text-xs"><Link to="/login" className="text-royal-600 hover:underline">Back to Log In</Link></p>
      </Card>
    </div>
  );
}

export function ResetPasswordPage() {
  const params = new URLSearchParams(window.location.search);
  const [token, setToken] = useState(params.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [status, setStatus] = useState<{ type: 'success' | 'danger'; text: string } | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword }),
      });
      setStatus({ type: 'success', text: res.message });
      setTimeout(() => navigate('/login'), 1600);
    } catch (err: any) {
      setStatus({ type: 'danger', text: err.message });
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <Card className="p-6 space-y-4">
        <h1 className="text-xl font-bold text-navy-900">Set New Password</h1>
        {status && <Alert variant={status.type}>{status.text}</Alert>}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-700">Reset Token</label>
            <Input required value={token} onChange={(e) => setToken(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">New Password</label>
            <Input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Min 8 chars, letters & numbers" />
          </div>
          <Button type="submit" className="w-full">Update Password</Button>
        </form>
      </Card>
    </div>
  );
}

export function VerifyEmailPage() {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token') || '';
  const [msg, setMsg] = useState('Verifying your email...');
  const [ok, setOk] = useState<boolean | null>(null);
  const { refreshUser } = useAuth();

  React.useEffect(() => {
    if (!token) {
      setOk(false);
      setMsg('No verification token provided.');
      return;
    }
    apiFetch('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) })
      .then((res) => { setOk(true); setMsg(res.message); refreshUser(); })
      .catch((err) => { setOk(false); setMsg(err.message); });
  }, [token]);

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <Card className="p-6 text-center space-y-4">
        <h1 className="text-xl font-bold text-navy-900">Email Verification</h1>
        <Alert variant={ok === null ? 'info' : ok ? 'success' : 'danger'}>{msg}</Alert>
        <Link to="/dashboard"><Button className="w-full">Go to Dashboard</Button></Link>
      </Card>
    </div>
  );
}
