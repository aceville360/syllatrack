import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import pocketbaseClient from '../utils/pocketbaseClient.js';
import { verifySessionToken } from '../utils/pocketbaseSession.js';
import logger from '../utils/logger.js';

const staffRouter = Router();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STAFF_ROLES = new Set(['teacher', 'hod']);

const clean = (value, max = 160) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

const publicStaff = (record) => ({
  id: record.id,
  name: record.name || '',
  email: record.email || '',
  role: record.role || '',
  subject: record.subject || '',
  class: record.class || '',
  active: record.active !== false,
  verified: Boolean(record.verified),
});

async function requireDirector(req, res) {
  let record;
  try {
    record = await verifySessionToken(req.headers.authorization);
  } catch {
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    return null;
  }

  if (record.role !== 'director') {
    res.status(403).json({ error: 'Only the school director can manage staff.' });
    return null;
  }

  if (record.active === false) {
    res.status(403).json({ error: 'This account has been deactivated.' });
    return null;
  }

  return record;
}

async function findSameSchoolStaff(director, staffId) {
  let staff;
  try {
    staff = await pocketbaseClient.collection('st_users').getOne(staffId);
  } catch {
    return null;
  }

  if (staff.school_id !== director.school_id) return null;
  return staff;
}

staffRouter.get('/', async (req, res) => {
  const director = await requireDirector(req, res);
  if (!director) return;

  try {
    const records = await pocketbaseClient.collection('st_users').getFullList({
      filter: pocketbaseClient.filter('school_id = {:schoolId}', {
        schoolId: director.school_id,
      }),
      sort: 'role,name',
    });

    return res.json({ staff: records.map(publicStaff) });
  } catch (error) {
    logger.error('Failed to list staff:', error);
    return res.status(500).json({ error: 'Could not load staff.' });
  }
});

staffRouter.post('/invite', async (req, res) => {
  const director = await requireDirector(req, res);
  if (!director) return;

  const name = clean(req.body?.name);
  const email = clean(req.body?.email).toLowerCase();
  const role = clean(req.body?.role, 20);
  const subject = clean(req.body?.subject, 80);
  const className = clean(req.body?.class, 40);

  if (!name) return res.status(422).json({ error: 'Enter the staff member’s name.' });
  if (!EMAIL_PATTERN.test(email)) {
    return res.status(422).json({ error: 'Enter a valid email address.' });
  }
  if (!STAFF_ROLES.has(role)) {
    return res.status(422).json({ error: 'Choose a teacher or HOD role.' });
  }
  if (!subject) {
    return res.status(422).json({ error: 'Choose the subject this staff member teaches.' });
  }
  if (role === 'teacher' && !className) {
    return res.status(422).json({ error: 'Choose the class this teacher leads.' });
  }

  try {
    const existing = await pocketbaseClient
      .collection('st_users')
      .getFirstListItem(pocketbaseClient.filter('email = {:email}', { email }))
      .catch((error) => {
        if (error?.status === 404) return null;
        throw error;
      });

    if (existing) {
      return res.status(409).json({ error: 'A user with this email already exists.' });
    }
  } catch (error) {
    logger.error('Staff invite email check failed:', error);
    return res.status(500).json({ error: 'Could not check the email address.' });
  }

  // A random temporary password is never shown; the invitee sets their own via
  // the password reset email. Marking them verified is safe because the reset
  // link is delivered to that address.
  const temporaryPassword = `${randomBytes(24).toString('base64url')}aA1`;

  let created;
  try {
    created = await pocketbaseClient.collection('st_users').create({
      email,
      password: temporaryPassword,
      passwordConfirm: temporaryPassword,
      name,
      role,
      subject,
      class: role === 'teacher' ? className : className || '',
      school_id: director.school_id,
      active: true,
      verified: true,
      emailVisibility: false,
    });
  } catch (error) {
    logger.error('Failed to create invited staff:', error);
    return res.status(500).json({ error: 'Could not create the staff account.' });
  }

  try {
    await pocketbaseClient.collection('st_users').requestPasswordReset(email);
  } catch (error) {
    logger.error('Failed to send staff invite email:', error);
    try {
      await pocketbaseClient.collection('st_users').delete(created.id);
    } catch (cleanupError) {
      logger.warn(`Could not roll back invited user ${created.id}: ${cleanupError.message}`);
    }
    return res.status(502).json({
      error: 'The invite email could not be sent. Check the mail settings and try again.',
    });
  }

  logger.info(`Staff invited to school ${director.school_id}: ${created.id}`);
  return res.status(201).json({ staff: publicStaff(created) });
});

staffRouter.patch('/:id', async (req, res) => {
  const director = await requireDirector(req, res);
  if (!director) return;

  const staff = await findSameSchoolStaff(director, req.params.id);
  if (!staff) return res.status(404).json({ error: 'Staff member not found.' });
  if (staff.role === 'director') {
    return res.status(403).json({ error: 'Director accounts cannot be edited here.' });
  }

  const patch = {};

  if (req.body?.name !== undefined) {
    const name = clean(req.body.name);
    if (!name) return res.status(422).json({ error: 'Name cannot be empty.' });
    patch.name = name;
  }

  if (req.body?.role !== undefined) {
    const role = clean(req.body.role, 20);
    if (!STAFF_ROLES.has(role)) {
      return res.status(422).json({ error: 'Choose a teacher or HOD role.' });
    }
    patch.role = role;
  }

  if (req.body?.subject !== undefined) {
    patch.subject = clean(req.body.subject, 80);
  }

  if (req.body?.class !== undefined) {
    patch.class = clean(req.body.class, 40);
  }

  if (req.body?.active !== undefined) {
    patch.active = Boolean(req.body.active);
  }

  if (Object.keys(patch).length === 0) {
    return res.status(422).json({ error: 'Nothing to update.' });
  }

  try {
    const updated = await pocketbaseClient.collection('st_users').update(staff.id, patch);
    return res.json({ staff: publicStaff(updated) });
  } catch (error) {
    logger.error('Failed to update staff:', error);
    return res.status(500).json({ error: 'Could not update the staff member.' });
  }
});

staffRouter.post('/:id/reset-password', async (req, res) => {
  const director = await requireDirector(req, res);
  if (!director) return;

  const staff = await findSameSchoolStaff(director, req.params.id);
  if (!staff) return res.status(404).json({ error: 'Staff member not found.' });
  if (staff.role === 'director') {
    return res.status(403).json({ error: 'Directors reset their own password in Account settings.' });
  }

  try {
    await pocketbaseClient.collection('st_users').requestPasswordReset(staff.email);
    return res.json({ success: true });
  } catch (error) {
    logger.error('Failed to send staff password reset:', error);
    return res.status(502).json({
      error: 'The reset email could not be sent. Check the mail settings and try again.',
    });
  }
});

export default staffRouter;
