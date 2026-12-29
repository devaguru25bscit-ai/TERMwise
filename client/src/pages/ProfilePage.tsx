import React, { useState } from 'react';
import { User, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiFetch } from '../lib/api';
import { Button, Card, Badge, Input, Textarea, Select, Alert } from '../components/ui';

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    bio: user?.bio || '',
    institution: user?.institution || '',
    learning_goal: user?.learning_goal || '',
    preferred_level: user?.preferred_level || 'beginner',
  });
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdMsg, setPwdMsg] = useState<{ type: 'success' | 'danger'; text: string } | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/auth/profile', { method: 'PUT', body: JSON.stringify(form) });
      await refreshUser();
      showToast('Profile saved successfully!', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);
    try {
      const res = await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setPwdMsg({ type: 'success', text: res.message });
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      setPwdMsg({ type: 'danger', text: err.message });
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-royal-600 text-xl font-bold text-white">
          {user?.avatar_initials}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-navy-900">{user?.full_name}</h1>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <span className="text-sm text-slate-600">{user?.email}</span>
            <Badge variant={user?.role === 'admin' ? 'navy' : 'blue'} className="capitalize">{user?.role}</Badge>
            <Badge variant={user?.email_verified ? 'green' : 'amber'}>
              <ShieldCheck className="h-3 w-3" /> {user?.email_verified ? 'Verified' : 'Unverified'}
            </Badge>
          </div>
        </div>
      </div>

      <Card className="p-6">
        <h2 className="text-base font-bold text-navy-900 mb-4 flex items-center gap-2">
          <User className="h-4 w-4 text-royal-600" /> Personal Profile
        </h2>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <Input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Institution</label>
              <Input value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Learning Level</label>
            <Select value={form.preferred_level} onChange={(e) => setForm({ ...form, preferred_level: e.target.value as any })}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Learning Goal</label>
            <Input value={form.learning_goal} onChange={(e) => setForm({ ...form, learning_goal: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Short Bio</label>
            <Textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
          </div>
          <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Profile'}</Button>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="text-base font-bold text-navy-900 mb-4 flex items-center gap-2">
          <Lock className="h-4 w-4 text-royal-600" /> Security & Password
        </h2>
        {pwdMsg && <Alert variant={pwdMsg.type} className="mb-4">{pwdMsg.text}</Alert>}
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Current Password</label>
              <Input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">New Password</label>
              <Input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Min 8 chars, letters & numbers" />
            </div>
          </div>
          <Button type="submit" variant="secondary">Update Password</Button>
        </form>
      </Card>
    </div>
  );
}
