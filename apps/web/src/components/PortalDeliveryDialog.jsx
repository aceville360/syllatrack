import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Copy, Globe, Mail, ShieldOff, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import pb from '@/lib/pocketbaseClient';
import {
  generatePortalToken,
  portalExpiryDate,
  sanitizePortalCard,
} from '@/lib/portal';
import { toast } from 'sonner';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PortalDeliveryDialog = ({ open, onClose, cardData, reportCard, onUpdated }) => {
  const { schoolId } = useAuth();
  const [expiry, setExpiry] = useState('30');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setExpiry('30');
    setEmail(cardData?.student?.guardian_email || '');
    setError('');
  }, [open, cardData]);

  const token = reportCard?.portal_token || '';
  const link = token ? `${window.location.origin}/portal/report-card/${token}` : '';
  const expired =
    reportCard?.portal_expires_at &&
    new Date(reportCard.portal_expires_at).getTime() < Date.now();

  const payloadForCard = (extra = {}) => ({
    school_id: schoolId,
    student_id: cardData.student.id,
    academic_year_id: cardData.academicYearId || '',
    academic_year: cardData.yearName || '',
    term: cardData.termName,
    class: cardData.student.class,
    conduct: cardData.remarks.conduct,
    teacher_comment: cardData.remarks.teacher_comment,
    head_comment: cardData.remarks.head_comment,
    next_term_start: cardData.nextTermStart || '',
    ...extra,
  });

  const publish = async () => {
    if (!schoolId || !cardData) return;
    setBusy(true);
    setError('');
    try {
      const nextToken = reportCard?.portal_token || generatePortalToken();
      const newToken = nextToken !== reportCard?.portal_token;
      const snapshot = {
        version: 1,
        generated_at: new Date().toISOString(),
        card: sanitizePortalCard(cardData),
      };
      const payload = payloadForCard({
        published: true,
        portal_token: nextToken,
        portal_expires_at: portalExpiryDate(expiry),
        portal_view_count: 0,
        portal_last_viewed_at: '',
        revoked_at: '',
        published_at: new Date().toISOString(),
        snapshot,
        ...(newToken ? { portal_sent_to: '', portal_sent_at: '' } : {}),
      });
      const saved = reportCard
        ? await pb.collection('st_report_cards').update(reportCard.id, payload, { $autoCancel: false })
        : await pb.collection('st_report_cards').create(payload, { $autoCancel: false });
      onUpdated?.(saved);
      try {
        await navigator.clipboard.writeText(
          `${window.location.origin}/portal/report-card/${nextToken}`
        );
        toast.success('Published. Portal link copied.');
      } catch {
        toast.success('Published to the portal.');
      }
    } catch (err) {
      console.error('Failed to publish report card:', err);
      setError('Could not publish the report card.');
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Portal link copied.');
    } catch {
      setError('Could not copy the link. Select it manually.');
    }
  };

  const revoke = async () => {
    if (!reportCard) return;
    if (!window.confirm('Revoke this portal link? The old link will stop working.')) return;
    setBusy(true);
    try {
      const saved = await pb.collection('st_report_cards').update(
        reportCard.id,
        {
          published: false,
          portal_token: '',
          revoked_at: new Date().toISOString(),
        },
        { $autoCancel: false }
      );
      onUpdated?.(saved);
      toast.success('Portal link revoked.');
    } catch (err) {
      console.error('Failed to revoke portal link:', err);
      setError('Could not revoke the link.');
    } finally {
      setBusy(false);
    }
  };

  const sendEmail = async () => {
    if (!reportCard || !link) {
      setError('Publish the report card before emailing it.');
      return;
    }
    if (expired) {
      setError('The portal link has expired. Renew it before emailing.');
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const delivery = await pb.collection('st_portal_deliveries').create(
        {
          school_id: schoolId,
          report_card_id: reportCard.id,
          recipient: email.trim(),
          link,
          student_name: cardData.student.name,
          school_name: cardData.school?.name || '',
          term: cardData.termName,
          status: 'queued',
        },
        { $autoCancel: false }
      );
      if (delivery.status === 'failed') {
        setError(delivery.error || 'The email could not be delivered.');
        return;
      }
      const saved = await pb.collection('st_report_cards').update(
        reportCard.id,
        { portal_sent_to: email.trim(), portal_sent_at: new Date().toISOString() },
        { $autoCancel: false }
      );
      onUpdated?.(saved);
      toast.success(
        delivery.status === 'skipped'
          ? 'Already emailed to this address with the private link.'
          : 'Email queued for delivery.'
      );
    } catch (err) {
      console.error('Failed to queue portal email:', err);
      setError('Could not queue the email.');
    } finally {
      setBusy(false);
    }
  };

  if (!cardData) return null;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="bg-card border-border sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-primary" /> Portal delivery
          </DialogTitle>
          <DialogDescription>
            {cardData.student.name} · {cardData.termName} · {cardData.yearName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {reportCard?.published && link ? (
            <div className="rounded-lg border border-border bg-background p-3 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Badge className={expired ? 'bg-warning/15 text-warning' : 'bg-success/15 text-success'}>
                  {expired ? 'Expired' : 'Published'}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {reportCard.portal_view_count || 0} view
                  {(reportCard.portal_view_count || 0) === 1 ? '' : 's'}
                  {reportCard.portal_sent_to ? ` · sent to ${reportCard.portal_sent_to}` : ''}
                </span>
              </div>
              <div className="flex gap-2">
                <Input readOnly value={link} className="bg-background font-mono text-xs" />
                <Button type="button" variant="outline" onClick={copyLink} title="Copy link">
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Expires:{' '}
                {reportCard.portal_expires_at
                  ? new Date(reportCard.portal_expires_at).toLocaleDateString()
                  : 'never'}
                {reportCard.portal_last_viewed_at
                  ? ` · last opened ${new Date(reportCard.portal_last_viewed_at).toLocaleString()}`
                  : ''}
              </p>
              {expired && (
                <Button size="sm" onClick={publish} disabled={busy}>
                  Renew for another {expiry} days
                </Button>
              )}
            </div>
          ) : (
            <div className="rounded-lg border border-border bg-background p-3 space-y-3">
              <p className="text-sm text-muted-foreground">
                Publish a read-only snapshot behind a private link. The learner's family does not
                need an account.
              </p>
              <div className="space-y-2">
                <Label>Link expiry</Label>
                <Select value={expiry} onValueChange={setExpiry}>
                  <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7">7 days</SelectItem>
                    <SelectItem value="30">30 days</SelectItem>
                    <SelectItem value="90">90 days</SelectItem>
                    <SelectItem value="never">Never</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={publish} disabled={busy}>
                {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Globe className="w-4 h-4 mr-2" />}
                {reportCard?.revoked_at ? 'Create new portal link' : 'Publish to portal'}
              </Button>
            </div>
          )}

          {reportCard?.published && link && (
            <div className="space-y-2">
              <Label htmlFor="portal-recipient">Email the link</Label>
              <div className="flex gap-2">
                <Input
                  id="portal-recipient"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="parent@example.com"
                  className="bg-background"
                />
                <Button type="button" variant="outline" onClick={sendEmail} disabled={busy}>
                  <Mail className="w-4 h-4 mr-2" /> Send
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Adds a delivery record; PocketBase's configured SMTP sends the email.
              </p>
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-lg border border-critical/30 bg-critical/10 px-3 py-2 text-sm text-critical">
              {error}
            </div>
          )}
        </div>

        <DialogFooter className="!justify-between">
          <div>
            {reportCard?.published && (
              <Button variant="outline" onClick={revoke} disabled={busy} className="text-critical border-critical/30">
                <ShieldOff className="w-4 h-4 mr-2" /> Revoke link
              </Button>
            )}
          </div>
          <Button variant="outline" onClick={onClose} disabled={busy}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default PortalDeliveryDialog;
