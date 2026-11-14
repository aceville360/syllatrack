import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { GraduationCap, MailCheck, MailWarning, Mail, ArrowLeft, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import pb from '@/lib/pocketbaseClient';
import { authErrorMessage, isValidEmail } from '@/lib/authValidation';

const VerifyEmailPage = () => {
  const { currentUser, refreshCurrentUser } = useAuth();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [state, setState] = useState(token ? 'verifying' : 'missing');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [resendIn, setResendIn] = useState(0);
  const [sending, setSending] = useState(false);
  const [verifiedSignedIn, setVerifiedSignedIn] = useState(false);
  const attempted = useRef(false);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setInterval(() => setResendIn((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => clearInterval(timer);
  }, [resendIn]);

  const verify = useCallback(async () => {
    if (!token) return;
    setState('verifying');
    try {
      await pb.collection('st_users').confirmVerification(token);

      if (pb.authStore.isValid) {
        try {
          await refreshCurrentUser();
          setVerifiedSignedIn(true);
        } catch {
          // The email is verified even if the local session could not refresh.
        }
      }

      setState('success');
    } catch (error) {
      setState('error');
      setMessage(
        authErrorMessage(
          error,
          'This verification link is invalid or has expired. Request a new one below.'
        )
      );
    }
  }, [token, refreshCurrentUser]);

  useEffect(() => {
    if (!token || attempted.current) return;
    attempted.current = true;
    verify();
  }, [token, verify]);

  const resend = async () => {
    if (!isValidEmail(email)) {
      setMessage('Enter the email address you registered with.');
      return;
    }
    setSending(true);
    setMessage('');
    try {
      await pb.collection('st_users').requestVerification(email.trim());
      setResendIn(30);
      setState('sent');
    } catch (error) {
      setMessage(authErrorMessage(error, 'Could not send the verification email.'));
    } finally {
      setSending(false);
    }
  };

  const resendForm = (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        resend();
      }}
      className="space-y-4"
    >
      <div className="space-y-2">
        <Label htmlFor="verify-email" className="text-slate-300">
          Email address
        </Label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <Input
            id="verify-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="pl-10 bg-slate-900 border-slate-800 text-slate-100 focus-visible:ring-blue-600 placeholder:text-slate-600"
            placeholder="director@school.edu"
            required
          />
        </div>
      </div>
      <Button
        type="submit"
        className="w-full bg-blue-600 hover:bg-blue-700 text-white h-11"
        disabled={sending || resendIn > 0}
      >
        {sending ? 'Sending...' : resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend verification email'}
      </Button>
    </form>
  );

  return (
    <>
      <Helmet>
        <title>Verify email - SyllaTrack</title>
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
            {state === 'verifying' ? (
              <CardContent className="py-16 text-center space-y-4">
                <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-slate-300">Verifying your email…</p>
              </CardContent>
            ) : state === 'success' ? (
              <>
                <CardHeader className="space-y-1 text-center pb-6">
                  <div className="mx-auto w-14 h-14 bg-emerald-500/15 rounded-full flex items-center justify-center mb-2">
                    <MailCheck className="w-7 h-7 text-emerald-300" />
                  </div>
                  <CardTitle className="text-2xl font-bold text-slate-100">Email verified</CardTitle>
                  <CardDescription className="text-slate-400">
                    Your address is confirmed. You can sign in now.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button asChild className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white">
                    <Link to={verifiedSignedIn ? '/dashboard' : '/login'}>
                      {verifiedSignedIn ? 'Continue to dashboard' : 'Sign in'}
                    </Link>
                  </Button>
                  <p className="text-xs text-slate-500 text-center flex items-center justify-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    New schools are asked to finish setup after signing in.
                  </p>
                </CardContent>
              </>
            ) : (
              <>
                <CardHeader className="space-y-1 text-center pb-6">
                  <div className="mx-auto w-14 h-14 bg-amber-500/15 rounded-full flex items-center justify-center mb-2">
                    <MailWarning className="w-7 h-7 text-amber-300" />
                  </div>
                  <CardTitle className="text-2xl font-bold text-slate-100">
                    {state === 'sent' ? 'Verification sent' : 'Verify your email'}
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    {state === 'sent'
                      ? 'Check your inbox for the new verification link.'
                      : 'This link is missing or has expired. Request a fresh one below.'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  {message && (
                    <div
                      role="alert"
                      className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300"
                    >
                      {message}
                    </div>
                  )}
                  {resendForm}
                  <div className="text-center">
                    <Link
                      to="/login"
                      className="inline-flex items-center text-sm text-slate-500 hover:text-slate-300"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to sign in
                    </Link>
                  </div>
                </CardContent>
              </>
            )}
          </Card>
        </div>
      </div>
    </>
  );
};

export default VerifyEmailPage;
