import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  GraduationCap,
  Mail,
  Lock,
  Building,
  Eye,
  EyeOff,
  KeyRound,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Globe,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import pb from '@/lib/pocketbaseClient.js';
import {
  authErrorMessage,
  isValidEmail,
  isValidOtp,
  normalizeOtp,
} from '@/lib/authValidation';

const inputClass =
  'pl-10 bg-slate-900 border-slate-800 text-slate-100 focus-visible:ring-blue-600 placeholder:text-slate-600';

const LoginPage = () => {
  const {
    login,
    finalizeLogin,
    requestEmailOtp,
    loginWithOtp,
    loginWithOAuth,
  } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [mode, setMode] = useState('password');
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [formError, setFormError] = useState('');
  const [action, setAction] = useState(null);
  const loading = Boolean(action);

  const [otpStage, setOtpStage] = useState('email');
  const [otpId, setOtpId] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [resendIn, setResendIn] = useState(0);

  const [otpEnabled, setOtpEnabled] = useState(false);
  const [oauthProviders, setOauthProviders] = useState([]);

  const [needsSchoolSelection, setNeedsSchoolSelection] = useState(false);
  const [availableSchools, setAvailableSchools] = useState([]);
  const [tempAuthData, setTempAuthData] = useState(null);

  const resetSuccess = searchParams.get('reset') === '1';

  const providerLabel = useMemo(
    () => ({
      google: 'Google',
      microsoft: 'Microsoft',
      github: 'GitHub',
      apple: 'Apple',
    }),
    []
  );

  useEffect(() => {
    let cancelled = false;

    const loadMethods = async () => {
      try {
        const methods = await pb.collection('st_users').listAuthMethods({ $autoCancel: false });
        if (cancelled) return;
        setOtpEnabled(Boolean(methods?.otp?.enabled));
        setOauthProviders(
          methods?.oauth2?.enabled
            ? (methods.oauth2.providers || []).filter((provider) => provider.clientId)
            : []
        );
      } catch (error) {
        // Password login still works if the methods endpoint is unavailable.
        console.error('Failed to load auth methods:', error);
      }
    };

    loadMethods();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setInterval(() => {
      setResendIn((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendIn]);

  const clearError = () => {
    if (formError) setFormError('');
  };

  const routeAfterAuth = async (user) => {
    if (user?.role === 'director' && user?.school_id) {
      try {
        const settings = await pb.collection('st_school_settings').getFullList({
          filter: pb.filter('school_id = {:schoolId}', { schoolId: user.school_id }),
          $autoCancel: false,
        });
        if (settings.length === 0) {
          navigate('/school-setup-wizard');
          return;
        }
      } catch (error) {
        console.error('Could not check school setup state:', error);
      }
    }
    navigate('/dashboard');
  };

  const finishAuth = async (result) => {
    if (result?.requiresSchoolSelection) {
      setAvailableSchools(result.schools || []);
      setTempAuthData({ user: result.tempUser, token: result.tempToken });
      setNeedsSchoolSelection(true);
      setAction(null);
      return;
    }

    if (result?.success) {
      await routeAfterAuth(result.user);
      return;
    }

    setFormError(
      authErrorMessage(
        { response: { message: result?.error || '' } },
        'Authentication failed. Please try again.'
      )
    );
    setAction(null);
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    if (!isValidEmail(email)) {
      setFormError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setFormError('Enter your password.');
      return;
    }

    setAction('password');
    try {
      const result = await login(email.trim(), password);
      await finishAuth(result);
    } catch (error) {
      setFormError(authErrorMessage(error, 'Unable to sign in. Please try again.'));
      setAction(null);
    }
  };

  const sendCode = async () => {
    setFormError('');
    if (!isValidEmail(email)) {
      setFormError('Enter a valid email address.');
      return;
    }

    setAction('otp-request');
    try {
      const id = await requestEmailOtp(email.trim());
      setOtpId(id);
      setOtpStage('code');
      setOtpCode('');
      setResendIn(30);
    } catch (error) {
      setFormError(
        authErrorMessage(error, 'Could not send a sign-in code. Please try again.')
      );
    } finally {
      setAction(null);
    }
  };

  const verifyCode = async (event) => {
    event.preventDefault();
    setFormError('');

    if (!isValidOtp(otpCode)) {
      setFormError('Enter the 6-digit code from the email.');
      return;
    }

    setAction('otp-verify');
    try {
      const result = await loginWithOtp(otpId, otpCode);
      await finishAuth(result);
    } catch (error) {
      setFormError(
        authErrorMessage(error, 'The code is incorrect or has expired. Request a new one.')
      );
      setAction(null);
    }
  };

  const handleOAuth = async (provider) => {
    setFormError('');
    setAction(`oauth:${provider}`);
    try {
      const result = await loginWithOAuth(provider);
      await finishAuth(result);
    } catch (error) {
      setFormError(
        authErrorMessage(error, `Could not continue with ${providerLabel[provider] || provider}.`)
      );
      setAction(null);
    }
  };

  const handleSchoolSelect = async (schoolId) => {
    setAction('school');
    try {
      await finalizeLogin(tempAuthData.user, tempAuthData.token, schoolId);
      await routeAfterAuth(tempAuthData.user);
    } catch (error) {
      setFormError(authErrorMessage(error, 'Failed to complete sign-in for that workspace.'));
      setAction(null);
    }
  };

  const cancelSchoolSelection = () => {
    setNeedsSchoolSelection(false);
    setTempAuthData(null);
    pb.authStore.clear();
    setAction(null);
  };

  const errorBox = formError ? (
    <div
      role="alert"
      aria-live="polite"
      className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300"
    >
      {formError}
    </div>
  ) : null;

  return (
    <>
      <Helmet>
        <title>Login - SyllaTrack</title>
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
            {needsSchoolSelection ? (
              <>
                <CardHeader className="space-y-1 text-center pb-6 border-b border-slate-800 bg-slate-900/50">
                  <div className="mx-auto w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mb-2">
                    <Building className="w-6 h-6 text-slate-300" />
                  </div>
                  <CardTitle className="text-xl font-bold text-slate-100">Select Workspace</CardTitle>
                  <CardDescription className="text-slate-400">
                    Your account is associated with multiple schools.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-6">
                  {errorBox}
                  <div className="space-y-3 mt-4">
                    {availableSchools.map((school) => (
                      <button
                        key={school.id}
                        onClick={() => handleSchoolSelect(school.id)}
                        disabled={loading}
                        className="w-full flex items-center justify-between p-4 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 hover:border-blue-500/50 transition-all text-left group disabled:opacity-50"
                      >
                        <div>
                          <p className="font-semibold text-slate-100 group-hover:text-white">{school.name}</p>
                          <p className="text-xs text-slate-500">{school.country || 'Region not specified'}</p>
                        </div>
                        <div className="w-8 h-8 rounded-full bg-slate-950 flex items-center justify-center text-slate-400 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                          <Building className="w-4 h-4" />
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="mt-6 text-center">
                    <button
                      type="button"
                      onClick={cancelSchoolSelection}
                      className="text-sm text-slate-500 hover:text-slate-300"
                    >
                      Cancel and return to login
                    </button>
                  </div>
                </CardContent>
              </>
            ) : (
              <>
                <CardHeader className="space-y-1 text-center pb-5">
                  <CardTitle className="text-2xl font-bold text-slate-100">Welcome back</CardTitle>
                  <CardDescription className="text-slate-400">
                    Sign in to your school workspace.
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-5">
                  {resetSuccess && (
                    <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
                      <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                      Password updated. Sign in with your new password.
                    </div>
                  )}

                  {otpEnabled ? (
                    <Tabs value={mode} onValueChange={(value) => { setMode(value); clearError(); }}>
                      <TabsList className="grid w-full grid-cols-2 bg-slate-900 border border-slate-800 p-1 h-10">
                        <TabsTrigger
                          value="password"
                          className="data-[state=active]:bg-slate-800 data-[state=active]:text-white text-slate-400"
                        >
                          <Lock className="w-3.5 h-3.5 mr-2" /> Password
                        </TabsTrigger>
                        <TabsTrigger
                          value="otp"
                          className="data-[state=active]:bg-slate-800 data-[state=active]:text-white text-slate-400"
                        >
                          <KeyRound className="w-3.5 h-3.5 mr-2" /> Email code
                        </TabsTrigger>
                      </TabsList>

                      <TabsContent value="password" className="mt-5 focus-visible:outline-none">
                        <form onSubmit={handlePasswordSubmit} className="space-y-5">
                          {passwordFormFields()}
                        </form>
                      </TabsContent>

                      <TabsContent value="otp" className="mt-5 focus-visible:outline-none">
                        {otpStage === 'email' ? (
                          <form
                            onSubmit={(event) => {
                              event.preventDefault();
                              sendCode();
                            }}
                            className="space-y-5"
                          >
                            <div className="space-y-2">
                              <Label htmlFor="otp-email" className="text-slate-300">
                                Email Address
                              </Label>
                              <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                                <Input
                                  id="otp-email"
                                  type="email"
                                  autoComplete="email"
                                  placeholder="admin@school.edu"
                                  value={email}
                                  onChange={(event) => {
                                    setEmail(event.target.value);
                                    clearError();
                                  }}
                                  className={inputClass}
                                  required
                                />
                              </div>
                            </div>
                            {errorBox}
                            <Button
                              type="submit"
                              className="w-full bg-blue-600 hover:bg-blue-700 text-white h-11"
                              disabled={loading}
                            >
                              {action === 'otp-request' ? 'Sending code...' : 'Email me a sign-in code'}
                              {action !== 'otp-request' && <ArrowRight className="w-4 h-4 ml-2" />}
                            </Button>
                            <p className="text-xs text-slate-500 text-center">
                              We will email a 6-digit code that expires in 5 minutes.
                            </p>
                          </form>
                        ) : (
                          <form onSubmit={verifyCode} className="space-y-5">
                            <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-400">
                              Code sent to <span className="text-slate-200">{email}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setOtpStage('email');
                                  setOtpId('');
                                  setOtpCode('');
                                  clearError();
                                }}
                                className="ml-2 text-blue-400 hover:text-blue-300"
                              >
                                Change
                              </button>
                            </div>

                            <div className="space-y-2">
                              <Label htmlFor="otp-code" className="text-slate-300">
                                Sign-in code
                              </Label>
                              <div className="relative">
                                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                                <Input
                                  id="otp-code"
                                  inputMode="numeric"
                                  autoComplete="one-time-code"
                                  placeholder="123456"
                                  value={otpCode}
                                  onChange={(event) => {
                                    setOtpCode(normalizeOtp(event.target.value));
                                    clearError();
                                  }}
                                  className={`${inputClass} tracking-[0.4em] text-lg`}
                                  maxLength={6}
                                  required
                                />
                              </div>
                            </div>

                            {errorBox}

                            <Button
                              type="submit"
                              className="w-full bg-blue-600 hover:bg-blue-700 text-white h-11"
                              disabled={loading || !isValidOtp(otpCode)}
                            >
                              {action === 'otp-verify' ? 'Verifying...' : 'Verify and sign in'}
                            </Button>

                            <div className="text-center text-sm text-slate-500">
                              {resendIn > 0 ? (
                                <span>Resend code in {resendIn}s</span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={sendCode}
                                  disabled={loading}
                                  className="text-blue-400 hover:text-blue-300"
                                >
                                  Resend code
                                </button>
                              )}
                            </div>
                          </form>
                        )}
                      </TabsContent>
                    </Tabs>
                  ) : (
                    <form onSubmit={handlePasswordSubmit} className="space-y-5">
                      {passwordFormFields()}
                    </form>
                  )}

                  {oauthProviders.length > 0 && (
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="h-px flex-1 bg-slate-800" />
                        <span className="text-xs uppercase tracking-wider text-slate-500">
                          or continue with
                        </span>
                        <div className="h-px flex-1 bg-slate-800" />
                      </div>
                      <div className="space-y-2">
                        {oauthProviders.map((provider) => (
                          <Button
                            key={provider.name}
                            type="button"
                            variant="outline"
                            onClick={() => handleOAuth(provider.name)}
                            disabled={loading}
                            className="w-full h-11 border-slate-800 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white"
                          >
                            <Globe className="w-4 h-4 mr-2" />
                            Continue with {provider.displayName || providerLabel[provider.name] || provider.name}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </>
            )}
          </Card>

          <div className="text-center mt-6 text-sm text-slate-500 space-y-2">
            <p>
              Does your school need an account?{' '}
              <Link to="/school-signup" className="text-blue-400 hover:text-blue-300 font-medium">
                Register here
              </Link>
            </p>
            <p className="flex items-center justify-center gap-1.5 text-xs text-slate-600">
              <ShieldCheck className="w-3.5 h-3.5" />
              Secure sign-in · password, email code and SSO
            </p>
          </div>
        </div>
      </div>
    </>
  );

  function passwordFormFields() {
    return (
      <>
        <div className="space-y-2">
          <Label htmlFor="email" className="text-slate-300">
            Email Address
          </Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="admin@school.edu"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                clearError();
              }}
              className={inputClass}
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-slate-300">
              Password
            </Label>
            <Link
              to={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ''}`}
              className="text-xs text-blue-400 hover:text-blue-300"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                clearError();
              }}
              className={`${inputClass} pr-10`}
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

        {errorBox}

        <Button
          type="submit"
          className="w-full bg-blue-600 hover:bg-blue-700 text-white h-11"
          disabled={loading}
        >
          {action === 'password' ? 'Signing in...' : 'Sign In'}
        </Button>
      </>
    );
  }
};

export default LoginPage;
