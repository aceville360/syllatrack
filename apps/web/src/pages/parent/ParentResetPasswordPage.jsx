import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import parentPocketbase from '@/lib/parentPocketbase';

const ParentResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (password !== confirm) return setError('Passwords do not match.');
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return setError('Use at least 8 characters with a letter and a number.');
    }
    setLoading(true);
    try {
      await parentPocketbase.collection('st_parents').confirmPasswordReset(token, password, confirm);
      setDone(true);
    } catch (err) {
      setError(err?.response?.message || 'This reset link is invalid or has expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet><title>Set parent password - SyllaTrack</title></Helmet>
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-950 border border-slate-800 rounded-xl shadow-2xl p-8 space-y-4">
          <h1 className="text-xl font-bold text-white">Choose a new password</h1>
          {done ? (
            <p className="text-sm text-slate-400">Password updated. <Link to="/parent/login" className="text-blue-400">Sign in</Link>.</p>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2"><Label className="text-slate-300">New password</Label><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="bg-slate-900 border-slate-800 text-slate-100" required /></div>
              <div className="space-y-2"><Label className="text-slate-300">Confirm password</Label><Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="bg-slate-900 border-slate-800 text-slate-100" required /></div>
              {error && <p className="text-sm text-red-300">{error}</p>}
              <Button type="submit" disabled={loading || !token} className="w-full bg-blue-600 hover:bg-blue-700">{loading ? 'Saving...' : 'Set password'}</Button>
            </form>
          )}
        </div>
      </div>
    </>
  );
};

export default ParentResetPasswordPage;
