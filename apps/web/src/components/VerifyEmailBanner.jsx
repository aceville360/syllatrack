import React, { useEffect, useState } from 'react';
import { MailWarning, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import pb from '@/lib/pocketbaseClient';
import { toast } from 'sonner';

const DISMISS_KEY = 'syllatrack_verify_banner_dismissed';

const VerifyEmailBanner = () => {
  const { currentUser } = useAuth();
  const [dismissed, setDismissed] = useState(
    () => sessionStorage.getItem(DISMISS_KEY) === '1'
  );
  const [sending, setSending] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setInterval(() => setResendIn((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => clearInterval(timer);
  }, [resendIn]);

  if (!currentUser || currentUser.verified || dismissed) return null;

  const resend = async () => {
    setSending(true);
    try {
      await pb.collection('st_users').requestVerification(currentUser.email);
      setResendIn(30);
      toast.success('Verification email sent.');
    } catch (error) {
      toast.error(
        error?.response?.message || 'Could not send the verification email right now.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-4 mb-3 rounded-lg border border-warning/30 bg-warning/10 p-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <MailWarning className="w-4 h-4 text-warning mt-0.5 shrink-0" />
          <div>
            <p className="text-xs font-semibold text-warning">Verify your email</p>
            <p className="text-[11px] text-muted-foreground">
              We sent a link to {currentUser.email}.
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Dismiss"
          onClick={() => {
            sessionStorage.setItem(DISMISS_KEY, '1');
            setDismissed(true);
          }}
          className="text-muted-foreground/60 hover:text-foreground"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <button
        type="button"
        onClick={resend}
        disabled={sending || resendIn > 0}
        className="w-full text-[11px] font-medium text-warning border border-warning/30 rounded px-2 py-1 hover:bg-warning/10 disabled:opacity-60"
      >
        {sending ? 'Sending...' : resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend email'}
      </button>
    </div>
  );
};

export default VerifyEmailBanner;
