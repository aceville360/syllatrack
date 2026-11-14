import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useParentAuth } from '@/contexts/ParentAuthContext';

const ParentRegisterPage = () => {
  const { register } = useParentAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      setError('Use at least 8 characters with a letter and a number.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please accept the Privacy Policy and Terms of Service to continue.');
      return;
    }
    setLoading(true);
    try {
      await register({ ...form, termsAccepted: true });
      setSent(true);
    } catch (err) {
      setError(err.message || 'Could not create the parent account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet><title>Parent sign up - SyllaTrack</title></Helmet>
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-950 border border-slate-800 rounded-xl shadow-2xl p-8 space-y-5">
          {sent ? (
            <div className="text-center space-y-4">
              <h1 className="text-xl font-bold text-white">Check your email</h1>
              <p className="text-sm text-slate-400">Verify {form.email}, then sign in and request your child's link.</p>
              <Button asChild className="w-full bg-blue-600 hover:bg-blue-700"><Link to="/parent/login">Go to sign in</Link></Button>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-white text-center">Create parent account</h1>
              <form onSubmit={submit} className="space-y-3">
                <div className="space-y-1"><Label className="text-slate-300">Full name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-slate-900 border-slate-800 text-slate-100" required /></div>
                <div className="space-y-1"><Label className="text-slate-300">Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="bg-slate-900 border-slate-800 text-slate-100" required /></div>
                <div className="space-y-1"><Label className="text-slate-300">Phone (optional)</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="bg-slate-900 border-slate-800 text-slate-100" /></div>
                <div className="space-y-1"><Label className="text-slate-300">Password</Label><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="bg-slate-900 border-slate-800 text-slate-100" required /></div>
                <label className="flex items-start gap-2 text-xs text-slate-400">
                  <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="mt-0.5" />
                  <span>I agree to the <Link to="/privacy" className="text-blue-400 underline">Privacy Policy</Link>, <Link to="/terms" className="text-blue-400 underline">Terms</Link> and <Link to="/data-processing" className="text-blue-400 underline">Data Processing</Link> terms.</span>
                </label>
                {error && <p className="text-sm text-red-300">{error}</p>}
                <Button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700">{loading ? 'Creating...' : 'Create account'}</Button>
              </form>
              <p className="text-center text-sm text-slate-400">Already registered? <Link to="/parent/login" className="text-blue-400">Sign in</Link></p>
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default ParentRegisterPage;
