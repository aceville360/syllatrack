import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { useParams } from 'react-router-dom';
import { Printer, Loader2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ReportCardDocument from '@/components/ReportCardDocument';
import apiServerClient from '@/lib/apiServerClient';

const PortalReportCardPage = () => {
  const { token } = useParams();
  const [snapshot, setSnapshot] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const response = await apiServerClient.fetch(`/portal/report-card/${token}`);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data?.error || 'This report card is not available.');
        }
        if (!cancelled) setSnapshot(data.snapshot);
      } catch (err) {
        if (!cancelled) setError(err.message || 'This report card is not available.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-slate-500" />
      </div>
    );
  }

  if (error || !snapshot?.card) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md text-center space-y-3">
          <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900">Report card not available</h1>
          <p className="text-sm text-slate-600">
            {error || 'This link is invalid, expired, or the report card has not been published.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Report card - SyllaTrack</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="min-h-screen bg-slate-100 py-6 px-4">
        <div className="max-w-4xl mx-auto mb-4 flex items-center justify-between print:hidden">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500">Published report card</p>
            <p className="text-sm text-slate-700">
              {snapshot.card.school?.name || 'School'} · {snapshot.card.termName} ·{' '}
              {snapshot.card.yearName}
            </p>
          </div>
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="w-4 h-4 mr-2" /> Print / save PDF
          </Button>
        </div>
        <div className="max-w-4xl mx-auto">
          <ReportCardDocument card={snapshot.card} />
        </div>
        <p className="max-w-4xl mx-auto mt-4 text-center text-xs text-slate-500 print:hidden">
          This link is private. Do not share it beyond the learner's family.
        </p>
      </div>
    </>
  );
};

export default PortalReportCardPage;
