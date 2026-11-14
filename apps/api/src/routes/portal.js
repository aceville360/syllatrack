import { Router } from 'express';
import pocketbaseClient from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';

const portalRouter = Router();

// Public, tokenised report-card delivery. The snapshot is written when the
// school publishes; only the snapshot is exposed, never the learner record or
// other school data.
portalRouter.get('/report-card/:token', async (req, res) => {
  const token = String(req.params.token || '');
  if (!/^[a-zA-Z0-9]{24,80}$/.test(token)) {
    return res.status(404).json({ error: 'Report card not found.' });
  }

  try {
    const records = await pocketbaseClient.collection('st_report_cards').getFullList({
      filter: pocketbaseClient.filter('portal_token = {:token} && published = true', { token }),
      perPage: 1,
      $autoCancel: false,
    });

    if (records.length === 0) {
      return res.status(404).json({ error: 'Report card not found or not published.' });
    }

    const record = records[0];
    if (record.portal_expires_at) {
      const expiry = new Date(record.portal_expires_at);
      if (!Number.isNaN(expiry.getTime()) && expiry.getTime() < Date.now()) {
        return res.status(410).json({ error: 'This report-card link has expired.' });
      }
    }

    // View tracking is best-effort; never fail the public read because of it.
    try {
      await pocketbaseClient.collection('st_report_cards').update(record.id, {
        portal_view_count: (Number(record.portal_view_count) || 0) + 1,
        portal_last_viewed_at: new Date().toISOString(),
      });
    } catch (error) {
      logger.warn('Could not record portal report-card view:', error?.message || error);
    }

    res.set('Cache-Control', 'no-store');
    res.set('X-Robots-Tag', 'noindex, nofollow');
    return res.json({
      snapshot: record.snapshot || null,
      published_at: record.published_at || record.updated,
      expires_at: record.portal_expires_at || null,
    });
  } catch (error) {
    logger.error('Failed to load portal report card:', error);
    return res.status(500).json({ error: 'Could not load the report card.' });
  }
});

export default portalRouter;
