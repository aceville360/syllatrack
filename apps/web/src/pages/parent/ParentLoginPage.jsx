import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useParentAuth } from '@/contexts/ParentAuthContext';
import parentPocketbase from '@/lib/parentPocketbase';
import { toast } from 'sonner';

const ParentLoginPage = () => {
  const { login } = useParentAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [unverified, setUnverified] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setUnverified(false);
    setLoading(true);
    try {
      await login(form.email.trim(), form.password);
      navigate('/parent', { replace: true });
    } catch (err) {
      if (err?.status === 403 || /verified/i.test(err?.response?.message || '')) {
        setUnverified(true);
        setError('Verify your email before signing in.');
      } else {
        setError('Email or password is incorrect.');
      }
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    try {
      await parentPocketbase.collection('st_parents').requestVerification(form.email.trim());
      toast.success('Verification email sent.');
    } catch {
      toast.error('Could not send the verification email.');
    }
  };

  return (
    <>
      <Helmet><title>Parent sign in - SyllaTrack</title></Helmet>
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="flex justify-center mb-8">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center">
                <GraduationCap className="w-7 h-7 text-white" />
              </div>
              <span className="text-2xl font-bold text-white">SyllaTrack</span>
            </Link>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-xl shadow-2xl p-8 space-y-6">
            <div className="text-center">
              <h1 className="text-2xl font-bold text-white">Parent portal</h1>
              <p className="text-sm text-slate-400 mt-1">See your child's report cards, attendance and progress.</p>
            </div>
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="parent-email" className="text-slate-300">Email</Label>
                <Input id="parent-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="bg-slate-900 border-slate-800 text-slate-100" required />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <Label htmlFor="parent-password" className="text-slate-300">Password</Label>
                  <Link to="/parent/forgot-password" className="text-xs text-blue-400">Forgot?</Link>
                </div>
                <Input id="parent-password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="bg-slate-900 border-slate-800 text-slate-100" required />
              </div>
              {error && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300 space-y-2">
                  <p>{error}</p>
                  {unverified && <Button type="button" size="sm" variant="outline" onClick={resend}>Resend verification</Button>}
                </div>
              )}
              <Button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700">
                {loading ? 'Signing in...' : 'Sign in'}
              </Button>
            </form>
            <p className="text-center text-sm text-slate-400">
              New parent? <Link to="/parent/register" className="text-blue-400">Create an account</Link>
            </p>
            <p className="text-center text-xs text-slate-500"><Link to="/login">Staff sign in</Link></p>
          </div>
        </div>
      </div>
    </>
  );
};

export default ParentLoginPage;
