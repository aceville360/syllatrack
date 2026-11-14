import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  GraduationCap,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  Circle,
  ShieldCheck,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import pb from '@/lib/pocketbaseClient';
import {
  authErrorMessage,
  isPasswordValid,
  passwordChecks,
  passwordStrength,
} from '@/lib/authValidation';

const ResetPasswordPage = () => {
  const { confirmPasswordReset } = useAuth();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) setError('');
  }, [token]);

  const checks = passwordChecks(password);
  const strength = passwordStrength(password);
  const mismatch = confirm.length > 0 && password !== confirm;

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (!token) {
      setError('This reset link is missing its token. Request a new link.');
      return;
    }
    if (!isPasswordValid(password)) {
      setError('Use at least 8 characters with a letter and a number.');
      return;
    }
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await confirmPasswordReset(token, password, password);
      // A password change invalidates the session; make sure no stale token lingers.
      pb.authStore.clear();
      localStorage.removeItem('syllatrack_user');
      setDone(true);
    } catch (err) {
      setError(
        authErrorMessage(
          err,
          'This reset link is invalid or has expired. Request a new one below.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Choose a new password - SyllaTrack</title>
      </Helmet>

      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="flex justify-center mb-8">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center group-hover:bg-blue-500 transition-colors">
                <GraduationCap className="w-7 h-7 text-white" />
              </div>
              <span className="text-2xl font-bold text-white tracking-tight">SyllaTrack</span>
            </Link>
          </div>

          <Card className="bg-slate-950 border-slate-800 shadow-2xl shadow-blue-900/10 overflow-hidden">
            {done ? (
              <>
                <CardHeader className="space-y-1 text-center pb-6">
                  <div className="mx-auto w-12 h-12 bg-emerald-500/15 rounded-full flex items-center justify-center mb-2">
                    <CheckCircle2 className="w-6 h-6 text-emerald-300" />
                  </div>
                  <CardTitle className="text-2xl font-bold text-slate-100">Password updated</CardTitle>
                  <CardDescription className="text-slate-400">
                    Your password has been changed. Sign in with your new password.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button asChild className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white">
                    <Link to="/login?reset=1">Sign in</Link>
                  </Button>
                </CardContent>
              </>
            ) : (
              <>
                <CardHeader className="space-y-1 text-center pb-6">
                  <CardTitle className="text-2xl font-bold text-slate-100">
                    Choose a new password
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    {token
                      ? 'Make it at least 8 characters and include a letter and a number.'
                      : 'This link is missing its reset token.'}
                  </CardDescription>
                </CardHeader>

                <CardContent>
                  {!token ? (
                    <div className="space-y-5">
                      <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                        This password reset link is incomplete. Request a fresh link to continue.
                      </div>
                      <Button asChild className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white">
                        <Link to="/forgot-password">Request a new link</Link>
                      </Button>
                      <div className="text-center">
                        <Link
                          to="/login"
                          className="inline-flex items-center text-sm text-slate-500 hover:text-slate-300"
                        >
                          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to sign in
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={submit} className="space-y-5">
                      <div className="space-y-2">
                        <Label htmlFor="new-password" className="text-slate-300">
                          New password
                        </Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                          <Input
                            id="new-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={password}
                            onChange={(event) => {
                              setPassword(event.target.value);
                              if (error) setError('');
                            }}
                            className="pl-10 pr-10 bg-slate-900 border-slate-800 text-slate-100 focus-visible:ring-blue-600"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((visible) => !visible)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="confirm-password" className="text-slate-300">
                          Confirm new password
                        </Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                          <Input
                            id="confirm-password"
                            type={showConfirm ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={confirm}
                            onChange={(event) => {
                              setConfirm(event.target.value);
                              if (error) setError('');
                            }}
                            className={`pl-10 pr-10 bg-slate-900 border-slate-800 text-slate-100 focus-visible:ring-blue-600 ${
                              mismatch ? 'border-red-500/50' : ''
                            }`}
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirm((visible) => !visible)}
                            aria-label={showConfirm ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                          >
                            {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5 rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                        <p className="text-xs text-slate-400 mb-1">
                          Password strength:{' '}
                          <span
                            className={
                              strength.score >= 3
                                ? 'text-emerald-300'
                                : strength.score === 2
                                  ? 'text-amber-300'
                                  : 'text-red-300'
                            }
                          >
                            {strength.label}
                          </span>
                        </p>
                        {[
                          { key: 'length', label: 'At least 8 characters' },
                          { key: 'letter', label: 'At least one letter' },
                          { key: 'number', label: 'At least one number' },
                        ].map((rule) => (
                          <div key={rule.key} className="flex items-center gap-2 text-xs">
                            {checks[rule.key] ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 text-slate-600" />
                            )}
                            <span className={checks[rule.key] ? 'text-slate-300' : 'text-slate-500'}>
                              {rule.label}
                            </span>
                          </div>
                        ))}
                        {mismatch && (
                          <p className="text-xs text-red-300 pt-1">The passwords do not match yet.</p>
                        )}
                      </div>

                      {error && (
                        <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                          {error}
                          {/invalid|expired/i.test(error) && (
                            <>
                              {' '}
                              <Link to="/forgot-password" className="underline hover:text-red-200">
                                Request a new link
                              </Link>
                            </>
                          )}
                        </div>
                      )}

                      <Button
                        type="submit"
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white h-11"
                        disabled={loading}
                      >
                        {loading ? 'Updating password...' : 'Update password'}
                      </Button>

                      <div className="flex items-center justify-center gap-1.5 text-xs text-slate-600">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Reset links work once and expire after one hour.
                      </div>
                    </form>
                  )}
                </CardContent>
              </>
            )}
          </Card>
        </div>
      </div>
    </>
  );
};

export default ResetPasswordPage;
