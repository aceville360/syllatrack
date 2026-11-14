import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  CheckCircle2,
  Circle,
  ShieldCheck,
  UserRound,
  Building,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import apiServerClient from '@/lib/apiServerClient';
import {
  authErrorMessage,
  isPasswordValid,
  passwordChecks,
  passwordStrength,
} from '@/lib/authValidation';
import { toast } from 'sonner';

const AccountPage = () => {
  const { currentUser, currentSchool } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const checks = passwordChecks(newPassword);
  const strength = passwordStrength(newPassword);
  const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (!currentPassword) {
      setError('Enter your current password.');
      return;
    }
    if (!isPasswordValid(newPassword)) {
      setError('Use at least 8 characters with a letter and a number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('Choose a password different from your current one.');
      return;
    }

    setLoading(true);
    try {
      const response = await apiServerClient.fetch('/account/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data?.error || data?.message || 'Could not update your password.');
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated');
    } catch (err) {
      setError(authErrorMessage(err, 'Could not update your password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Account settings - SyllaTrack</title>
      </Helmet>

      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
              <div>
                <h1 className="text-3xl font-bold text-foreground">Account settings</h1>
                <p className="text-muted-foreground mt-1">
                  Your profile and sign-in security.
                </p>
              </div>

              <Card className="bg-card border-border shadow-sm">
                <CardHeader className="border-b border-border bg-muted/10 pb-4">
                  <CardTitle className="flex items-center gap-2">
                    <UserRound className="w-5 h-5 text-primary" /> Profile
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Name</p>
                    <p className="text-sm font-medium text-foreground">{currentUser?.name || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Email</p>
                    <p className="text-sm font-medium text-foreground break-all">
                      {currentUser?.email || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Role</p>
                    <Badge variant="outline" className="capitalize">{currentUser?.role || '—'}</Badge>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">School</p>
                    <p className="text-sm font-medium text-foreground inline-flex items-center gap-1.5">
                      <Building className="w-4 h-4 text-muted-foreground" />
                      {currentSchool?.name || '—'}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card border-border shadow-sm">
                <CardHeader className="border-b border-border bg-muted/10 pb-4">
                  <CardTitle className="flex items-center gap-2">
                    <KeyRound className="w-5 h-5 text-primary" /> Change password
                  </CardTitle>
                  <CardDescription>
                    You will stay signed in on this device. Use a password you do not use elsewhere.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-6">
                  <form onSubmit={submit} className="max-w-xl space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="current-password">Current password</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="current-password"
                          type={showCurrent ? 'text' : 'password'}
                          autoComplete="current-password"
                          value={currentPassword}
                          onChange={(event) => {
                            setCurrentPassword(event.target.value);
                            if (error) setError('');
                          }}
                          className="pl-10 pr-10 bg-background"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrent((value) => !value)}
                          aria-label={showCurrent ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="new-password">New password</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            id="new-password"
                            type={showNew ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={newPassword}
                            onChange={(event) => {
                              setNewPassword(event.target.value);
                              if (error) setError('');
                            }}
                            className="pl-10 pr-10 bg-background"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowNew((value) => !value)}
                            aria-label={showNew ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          >
                            {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="confirm-new-password">Confirm new password</Label>
                        <Input
                          id="confirm-new-password"
                          type="password"
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(event) => {
                            setConfirmPassword(event.target.value);
                            if (error) setError('');
                          }}
                          className={`bg-background ${mismatch ? 'border-destructive' : ''}`}
                          required
                        />
                      </div>
                    </div>

                    <div className="rounded-lg border border-border bg-muted/10 p-3 space-y-1.5">
                      <p className="text-xs text-muted-foreground">
                        Strength:{' '}
                        <span
                          className={
                            strength.score >= 3
                              ? 'text-success'
                              : strength.score === 2
                                ? 'text-warning'
                                : 'text-critical'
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
                            <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-muted-foreground/50" />
                          )}
                          <span className={checks[rule.key] ? 'text-foreground' : 'text-muted-foreground'}>
                            {rule.label}
                          </span>
                        </div>
                      ))}
                      {mismatch && (
                        <p className="text-xs text-critical">The new passwords do not match yet.</p>
                      )}
                    </div>

                    {error && (
                      <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                        {error}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Forgot it? Sign out and use “Forgot password”.
                      </p>
                      <Button type="submit" disabled={loading}>
                        {loading ? 'Updating...' : 'Update password'}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>
          </main>
          <Footer />
        </div>
      </div>
    </>
  );
};

export default AccountPage;
