import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { GraduationCap, Mail, MailCheck, ArrowLeft, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { authErrorMessage, isValidEmail } from '@/lib/authValidation';

const ForgotPasswordPage = () => {
  const { requestPasswordReset } = useAuth();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setInterval(() => setResendIn((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => clearInterval(timer);
  }, [resendIn]);

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (!isValidEmail(email)) {
      setError('Enter the email address for your account.');
      return;
    }

    setLoading(true);
    try {
      await requestPasswordReset(email.trim());
      setSent(true);
      setResendIn(30);
    } catch (err) {
      setError(authErrorMessage(err, 'Could not send the reset email. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    if (resendIn > 0) return;
    setLoading(true);
    setError('');
    try {
      await requestPasswordReset(email.trim());
      setResendIn(30);
    } catch (err) {
      setError(authErrorMessage(err, 'Could not resend the reset email.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Reset password - SyllaTrack</title>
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
            {sent ? (
              <>
                <CardHeader className="space-y-1 text-center pb-6">
                  <div className="mx-auto w-12 h-12 bg-emerald-500/15 rounded-full flex items-center justify-center mb-2">
                    <MailCheck className="w-6 h-6 text-emerald-300" />
                  </div>
                  <CardTitle className="text-2xl font-bold text-slate-100">Check your email</CardTitle>
                  <CardDescription className="text-slate-400">
                    If an account exists for <span className="text-slate-200">{email}</span>, we
                    sent a password reset link. It expires in one hour.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  {error && (
                    <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                      {error}
                    </div>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resend}
                    disabled={loading || resendIn > 0}
                    className="w-full h-11 border-slate-800 bg-slate-900 text-slate-200 hover:bg-slate-800"
                  >
                    {loading ? 'Sending...' : resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend email'}
                  </Button>
                  <Button asChild className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white">
                    <Link to="/login">Back to sign in</Link>
                  </Button>
                  <p className="text-xs text-slate-500 text-center">
                    Didn&apos;t get it? Check spam or ask your school administrator to confirm your
                    email address.
                  </p>
                  <div className="flex items-center justify-center gap-1.5 text-xs text-slate-600">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    For your security, we do not reveal whether an account exists.
                  </div>
                </CardContent>
              </>
            ) : (
              <>
                <CardHeader className="space-y-1 text-center pb-6">
                  <CardTitle className="text-2xl font-bold text-slate-100">Forgot password?</CardTitle>
                  <CardDescription className="text-slate-400">
                    Enter your email and we will send you a reset link.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={submit} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="reset-email" className="text-slate-300">
                        Email Address
                      </Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <Input
                          id="reset-email"
                          type="email"
                          autoComplete="email"
                          placeholder="admin@school.edu"
                          value={email}
                          onChange={(event) => {
                            setEmail(event.target.value);
                            if (error) setError('');
                          }}
                          className="pl-10 bg-slate-900 border-slate-800 text-slate-100 focus-visible:ring-blue-600 placeholder:text-slate-600"
                          required
                        />
                      </div>
                    </div>

                    {error && (
                      <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                        {error}
                      </div>
                    )}

                    <Button
                      type="submit"
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white h-11"
                      disabled={loading}
                    >
                      {loading ? 'Sending reset link...' : 'Send reset link'}
                    </Button>

                    <div className="text-center">
                      <Link
                        to="/login"
                        className="inline-flex items-center text-sm text-slate-500 hover:text-slate-300"
                      >
                        <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to sign in
                      </Link>
                    </div>
                  </form>
                </CardContent>
              </>
            )}
          </Card>
        </div>
      </div>
    </>
  );
};

export default ForgotPasswordPage;
