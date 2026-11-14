import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import parentPocketbase from '@/lib/parentPocketbase';

const ParentForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      await parentPocketbase.collection('st_parents').requestPasswordReset(email.trim());
    } catch {
      // Never reveal whether the account exists.
    } finally {
      setLoading(false);
      setSent(true);
    }
  };

  return (
    <>
      <Helmet><title>Parent password reset - SyllaTrack</title></Helmet>
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-950 border border-slate-800 rounded-xl shadow-2xl p-8 space-y-4">
          <h1 className="text-xl font-bold text-white">Reset parent password</h1>
          {sent ? (
            <p className="text-sm text-slate-400">If that email is registered, a reset link has been sent.</p>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2"><Label className="text-slate-300">Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-slate-900 border-slate-800 text-slate-100" required /></div>
              <Button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700">{loading ? 'Sending...' : 'Send reset link'}</Button>
            </form>
          )}
          <p className="text-center text-sm"><Link to="/parent/login" className="text-blue-400">Back to sign in</Link></p>
        </div>
      </div>
    </>
  );
};

export default ParentForgotPasswordPage;
