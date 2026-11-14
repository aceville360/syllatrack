import { Router } from 'express';
import pocketbaseClient from '../utils/pocketbaseClient.js';
import { verifySessionToken } from '../utils/pocketbaseSession.js';
import logger from '../utils/logger.js';

const parentLinksRouter = Router();

parentLinksRouter.use(async (req, res, next) => {
  try {
    req.staff = await verifySessionToken(req.headers.authorization);
    if (!['director', 'hod'].includes(req.staff.role)) {
      return res.status(403).json({ error: 'Only directors and HODs can review parent links.' });
    }
    next();
  } catch {
    return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
  }
});

parentLinksRouter.get('/', async (req, res) => {
  try {
    const links = await pocketbaseClient.collection('st_parent_links').getFullList({
      filter: pocketbaseClient.filter('school_id = {:schoolId}', { schoolId: req.staff.school_id }),
      sort: '-created',
    });

    const rows = await Promise.all(
      links.map(async (link) => {
        const [parent, student] = await Promise.all([
          pocketbaseClient.collection('st_parents').getOne(link.parent_id).catch(() => null),
          pocketbaseClient.collection('st_students').getOne(link.student_id).catch(() => null),
        ]);
        return {
          id: link.id,
          status: link.status,
          relationship: link.relationship,
          note: link.note,
          created: link.created,
          reviewed_at: link.reviewed_at,
          parent: parent
            ? { id: parent.id, name: parent.name, email: parent.email, phone: parent.phone }
            : null,
          student: student
            ? { id: student.id, name: student.name, class: student.class, admission_no: student.admission_no }
            : null,
        };
      })
    );

    return res.json({ links: rows.filter((row) => row.parent && row.student) });
  } catch (error) {
    logger.error('Failed to list parent links:', error);
    return res.status(500).json({ error: 'Could not load parent link requests.' });
  }
});

parentLinksRouter.post('/:id', async (req, res) => {
  const { status } = req.body || {};
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(422).json({ error: 'Status must be approved or rejected.' });
  }

  try {
    const link = await pocketbaseClient.collection('st_parent_links').getOne(req.params.id);
    if (link.school_id !== req.staff.school_id) {
      return res.status(403).json({ error: 'This request belongs to another school.' });
    }
    const updated = await pocketbaseClient.collection('st_parent_links').update(link.id, {
      status,
      reviewed_by: req.staff.id,
      reviewed_at: new Date().toISOString(),
    });
    return res.json({ success: true, link: { id: updated.id, status: updated.status } });
  } catch (error) {
    logger.error('Failed to review parent link:', error);
    return res.status(500).json({ error: 'Could not review the request.' });
  }
});

export default parentLinksRouter;
