import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { School, User, Lock, Mail, MailCheck, MapPin, Globe, Building, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { isPasswordValid } from '@/lib/authValidation';
import apiServerClient from '@/lib/apiServerClient';
import pb from '@/lib/pocketbaseClient.js';

const SchoolSignupPage = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [resendIn, setResendIn] = useState(0);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  
  const [formData, setFormData] = useState({
    school_name: '',
    school_email: '',
    country: 'Uganda',
    district: '',
    admin_name: '',
    admin_email: '',
    password: ''
  });

  const handleChange = (e) => setFormData({ ...formData, [e.target.id]: e.target.value });

  React.useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setInterval(() => setResendIn((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => clearInterval(timer);
  }, [resendIn]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isPasswordValid(formData.password)) {
      setError('Use at least 8 characters with a letter and a number.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }

    setLoading(true);
    try {
      const response = await apiServerClient.fetch('/signup/school', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolName: formData.school_name,
          schoolEmail: formData.school_email,
          country: formData.country,
          district: formData.district,
          directorName: formData.admin_name,
          directorEmail: formData.admin_email,
          password: formData.password,
          termsAccepted: true,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data?.error || 'Could not create the school. Please try again.');
      }

      setSubmittedEmail(data.email || formData.admin_email);
      setResendIn(30);
      toast.success('School created. Check your email to verify the account.');
    } catch (err) {
      setError(err.message || 'Could not create the school. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const resendVerification = async () => {
    if (resendIn > 0) return;
    try {
      await pb.collection('st_users').requestVerification(submittedEmail);
      setResendIn(30);
      toast.success('Verification email sent.');
    } catch (err) {
      toast.error(
        err?.response?.message || 'Could not resend the verification email right now.'
      );
    }
  };

  return (
    <>
      <Helmet>
        <title>Register Your School - SyllaTrack</title>
      </Helmet>

      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4 py-12 font-sans">
        <div className="w-full max-w-2xl">
          <div className="text-center mb-10">
            <Link to="/" className="inline-flex items-center gap-2 mb-6 hover:opacity-80 transition-opacity">
              <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-900/20">
                <School className="w-7 h-7 text-white" />
              </div>
            </Link>
            <h1 className="text-3xl md:text-4xl font-extrabold text-slate-100 tracking-tight">Register Your School</h1>
            <p className="text-slate-400 mt-2 text-lg">Join the intelligent curriculum management platform.</p>
          </div>

          <Card className="bg-slate-950 border-slate-800 shadow-2xl">
            <CardContent className="pt-8 px-6 sm:px-10">
              {submittedEmail ? (
                <div className="py-8 text-center space-y-5">
                  <div className="mx-auto w-14 h-14 bg-emerald-500/15 rounded-full flex items-center justify-center">
                    <MailCheck className="w-7 h-7 text-emerald-300" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xl font-bold text-slate-100">Check your email</h3>
                    <p className="text-slate-400 text-sm">
                      We sent a verification link to{' '}
                      <span className="text-slate-200">{submittedEmail}</span>. Confirm it, then
                      sign in to finish setting up the school.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resendVerification}
                      disabled={resendIn > 0}
                      className="border-slate-800 bg-slate-900 text-slate-200 hover:bg-slate-800"
                    >
                      {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend verification email'}
                    </Button>
                    <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white">
                      <Link to="/login">Go to sign in</Link>
                    </Button>
                  </div>
                  <p className="text-xs text-slate-500 flex items-center justify-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    You cannot sign in until the email address is verified.
                  </p>
                </div>
              ) : (
              <form onSubmit={handleSubmit} className="space-y-8">
                
                {/* School Info Section */}
                <div className="space-y-5">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
                    <Building className="w-4 h-4 text-blue-500" />
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">Institution Details</h3>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <Label htmlFor="school_name" className="text-slate-300">School Name *</Label>
                      <div className="relative">
                        <School className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <Input id="school_name" required value={formData.school_name} onChange={handleChange} className="pl-10 bg-slate-900 border-slate-800 text-slate-100 placeholder:text-slate-600" placeholder="e.g. Sankara Academy" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="school_email" className="text-slate-300">Official Email *</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <Input id="school_email" type="email" required value={formData.school_email} onChange={handleChange} className="pl-10 bg-slate-900 border-slate-800 text-slate-100 placeholder:text-slate-600" placeholder="info@school.edu" />
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <Label className="text-slate-300">Country *</Label>
                      <Select value={formData.country} onValueChange={(val) => setFormData({...formData, country: val})}>
                        <SelectTrigger className="bg-slate-900 border-slate-800 text-slate-100">
                          <div className="flex items-center gap-2">
                            <Globe className="w-4 h-4 text-slate-500" />
                            <SelectValue placeholder="Select country" />
                          </div>
                        </SelectTrigger>
                        <SelectContent className="bg-slate-900 border-slate-800 text-slate-100">
                          <SelectItem value="Uganda">Uganda</SelectItem>
                          <SelectItem value="Kenya">Kenya</SelectItem>
                          <SelectItem value="Rwanda">Rwanda</SelectItem>
                          <SelectItem value="Tanzania">Tanzania</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="district" className="text-slate-300">District / Region</Label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <Input id="district" value={formData.district} onChange={handleChange} className="pl-10 bg-slate-900 border-slate-800 text-slate-100 placeholder:text-slate-600" placeholder="e.g. Kampala" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Admin Account Section */}
                <div className="space-y-5 pt-2">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
                    <User className="w-4 h-4 text-blue-500" />
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">Director Account</h3>
                  </div>
                  
                  <div className="grid grid-cols-1 gap-5">
                    <div className="space-y-2">
                      <Label htmlFor="admin_name" className="text-slate-300">Full Name *</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <Input id="admin_name" required value={formData.admin_name} onChange={handleChange} className="pl-10 bg-slate-900 border-slate-800 text-slate-100 placeholder:text-slate-600" placeholder="Director's Name" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <Label htmlFor="admin_email" className="text-slate-300">Admin Login Email *</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <Input id="admin_email" type="email" required value={formData.admin_email} onChange={handleChange} className="pl-10 bg-slate-900 border-slate-800 text-slate-100 placeholder:text-slate-600" placeholder="director@school.edu" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password" className="text-slate-300">Password *</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <Input id="password" type="password" required minLength={8} value={formData.password} onChange={handleChange} className="pl-10 bg-slate-900 border-slate-800 text-slate-100 placeholder:text-slate-600" placeholder="Min 8 chars, letter + number" />
                      </div>
                    </div>
                  </div>
                </div>

                {error && (
                  <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                    {error}
                  </div>
                )}

                <label className="flex items-start gap-2 text-sm text-slate-300">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(event) => setAcceptedTerms(event.target.checked)}
                    className="mt-1"
                    required
                  />
                  <span>
                    I agree to the <Link to="/terms" className="text-blue-400 underline">Terms of Service</Link>,
                    <Link to="/privacy" className="text-blue-400 underline"> Privacy Policy</Link> and
                    <Link to="/data-processing" className="text-blue-400 underline"> Data Processing terms</Link>,
                    and I am authorised to register this school.
                  </span>
                </label>

                <div className="pt-6 pb-2">
                  <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white h-14 text-lg font-bold shadow-lg shadow-blue-900/20" disabled={loading}>
                    {loading ? 'Creating Environment...' : 'Complete Registration'}
                  </Button>
                </div>
              </form>
              )}
            </CardContent>
          </Card>
          
          <div className="text-center mt-8 text-sm text-slate-500">
            Already registered your school? <Link to="/login" className="text-blue-400 hover:text-blue-300 font-semibold ml-1">Sign in here</Link>
          </div>
        </div>
      </div>
    </>
  );
};

export default SchoolSignupPage;