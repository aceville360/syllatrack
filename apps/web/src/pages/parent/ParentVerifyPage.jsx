import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import parentPocketbase from '@/lib/parentPocketbase';

const ParentVerifyPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState(token ? 'verifying' : 'missing');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    parentPocketbase.collection('st_parents').confirmVerification(token)
      .then(() => { if (!cancelled) setStatus('success'); })
      .catch((error) => {
        if (cancelled) return;
        setStatus('error');
        setMessage(error?.response?.message || 'This verification link is invalid or has expired.');
      });
    return () => { cancelled = true; };
  }, [token]);

  return (
    <>
      <Helmet><title>Verify parent email - SyllaTrack</title></Helmet>
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-950 border border-slate-800 rounded-xl shadow-2xl p-8 text-center space-y-4">
          {status === 'verifying' && <Loader2 className="w-10 h-10 animate-spin text-blue-400 mx-auto" />}
          {status === 'success' && <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />}
          {status === 'error' && <AlertTriangle className="w-12 h-12 text-amber-400 mx-auto" />}
          <h1 className="text-xl font-bold text-white">
            {status === 'success' ? 'Email verified' : status === 'verifying' ? 'Verifying...' : 'Verification problem'}
          </h1>
          <p className="text-sm text-slate-400">{status === 'success' ? 'You can sign in to the parent portal.' : message}</p>
          <Button asChild className="w-full bg-blue-600 hover:bg-blue-700"><Link to="/parent/login">Go to parent sign in</Link></Button>
        </div>
      </div>
    </>
  );
};

export default ParentVerifyPage;
