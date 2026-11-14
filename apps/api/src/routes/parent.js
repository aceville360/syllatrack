import { Router } from 'express';
import pocketbaseClient from '../utils/pocketbaseClient.js';
import { verifyParentToken } from '../utils/parentSession.js';
import logger from '../utils/logger.js';

const parentRouter = Router();

const asArray = (value) => (Array.isArray(value) ? value : []);

parentRouter.post('/register', async (req, res) => {
  const { name, email, phone, password, termsAccepted } = req.body || {};
  if (termsAccepted !== true) {
    return res.status(422).json({ error: 'Accept the Privacy Policy and Terms of Service to continue.' });
  }
  if (!String(name || '').trim() || !String(email || '').trim()) {
    return res.status(422).json({ error: 'Name and email are required.' });
  }
  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    !/[A-Za-z]/.test(password) ||
    !/\d/.test(password)
  ) {
    return res.status(422).json({ error: 'Use at least 8 characters with a letter and a number.' });
  }

  try {
    const record = await pocketbaseClient.collection('st_parents').create({
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      phone: String(phone || '').trim(),
      password,
      passwordConfirm: password,
      notify_email: true,
      notify_in_app: true,
      verified: false,
      terms_accepted_at: new Date().toISOString(),
    });
    return res.status(201).json({ success: true, email: record.email });
  } catch (error) {
    logger.warn('Parent registration failed:', error?.message || error);
    const message =
      error?.status === 400
        ? 'That email is already registered, or the details are invalid.'
        : 'Could not create the parent account.';
    return res.status(error?.status === 400 ? 409 : 500).json({ error: message });
  }
});

parentRouter.get('/schools', async (_req, res) => {
  try {
    const records = await pocketbaseClient.collection('st_schools').getFullList({
      sort: 'name',
      fields: 'id,name',
    });
    return res.json({ schools: records.map((school) => ({ id: school.id, name: school.name })) });
  } catch (error) {
    logger.error('Failed to list schools for parent portal:', error);
    return res.status(500).json({ error: 'Could not load schools.' });
  }
});

parentRouter.use(async (req, res, next) => {
  try {
    req.parent = await verifyParentToken(req.headers.authorization);
    next();
  } catch {
    return res.status(401).json({ error: 'Your parent session has expired. Please sign in again.' });
  }
});

parentRouter.patch('/preferences', async (req, res) => {
  const {
    notify_email,
    notify_in_app,
    notify_sms,
    notify_whatsapp,
    phone,
    whatsapp_number,
  } = req.body || {};

  const cleanPhone = String(phone || '').trim().slice(0, 32);
  const cleanWhatsapp = String(whatsapp_number || '').trim().slice(0, 32);
  const phonePattern = /^\+?[0-9][0-9\s-]{6,30}$/;
  if (cleanPhone && !phonePattern.test(cleanPhone)) {
    return res.status(422).json({ error: 'Enter a valid phone number.' });
  }
  if (cleanWhatsapp && !phonePattern.test(cleanWhatsapp)) {
    return res.status(422).json({ error: 'Enter a valid WhatsApp number.' });
  }
  if (notify_sms && !cleanPhone) {
    return res.status(422).json({ error: 'Add a phone number before enabling SMS.' });
  }
  if (notify_whatsapp && !cleanWhatsapp) {
    return res.status(422).json({ error: 'Add a WhatsApp number before enabling WhatsApp.' });
  }

  try {
    const updated = await pocketbaseClient.collection('st_parents').update(req.parent.id, {
      notify_email: Boolean(notify_email),
      notify_in_app: Boolean(notify_in_app),
      notify_sms: Boolean(notify_sms),
      notify_whatsapp: Boolean(notify_whatsapp),
      phone: cleanPhone,
      whatsapp_number: cleanWhatsapp,
    });
    return res.json({
      success: true,
      preferences: {
        notify_email: updated.notify_email,
        notify_in_app: updated.notify_in_app,
        notify_sms: updated.notify_sms,
        notify_whatsapp: updated.notify_whatsapp,
        phone: updated.phone,
        whatsapp_number: updated.whatsapp_number,
      },
    });
  } catch (error) {
    logger.error('Failed to save parent preferences:', error);
    return res.status(500).json({ error: 'Could not save notification preferences.' });
  }
});

parentRouter.post('/link-request', async (req, res) => {
  const { schoolId, admissionNo, relationship, note } = req.body || {};
  if (!schoolId || !String(admissionNo || '').trim()) {
    return res.status(422).json({ error: 'Select a school and enter the learner admission number or LIN.' });
  }

  try {
    const school = await pocketbaseClient.collection('st_schools').getOne(schoolId);
    const value = String(admissionNo).trim();
    const filter = pocketbaseClient.filter(
      'school_id = {:schoolId} && (admission_no = {:value} || lin = {:value})',
      { schoolId: school.id, value }
    );
    const students = await pocketbaseClient.collection('st_students').getList(1, 5, { filter });
    if (students.items.length === 0) {
      return res.status(404).json({ error: 'No learner matches that admission number or LIN at this school.' });
    }

    const student = students.items[0];
    const existing = await pocketbaseClient.collection('st_parent_links').getFullList({
      filter: pocketbaseClient.filter('parent_id = {:parentId} && student_id = {:studentId}', {
        parentId: req.parent.id,
        studentId: student.id,
      }),
    });
    if (existing[0]) {
      return res.status(409).json({
        error:
          existing[0].status === 'approved'
            ? 'This learner is already linked to your account.'
            : 'A request for this learner is already waiting for school approval.',
      });
    }

    const link = await pocketbaseClient.collection('st_parent_links').create({
      parent_id: req.parent.id,
      student_id: student.id,
      school_id: school.id,
      relationship: String(relationship || 'Parent').trim(),
      status: 'pending',
      note: String(note || '').trim(),
    });

    return res.status(201).json({
      success: true,
      link: {
        id: link.id,
        status: link.status,
        student: { id: student.id, name: student.name, class: student.class },
        school: { id: school.id, name: school.name },
      },
    });
  } catch (error) {
    logger.error('Parent link request failed:', error);
    return res.status(500).json({ error: 'Could not submit the link request.' });
  }
});

parentRouter.get('/children', async (req, res) => {
  try {
    const links = await pocketbaseClient.collection('st_parent_links').getFullList({
      filter: pocketbaseClient.filter('parent_id = {:parentId}', { parentId: req.parent.id }),
      sort: '-created',
    });

    const approved = links.filter((link) => link.status === 'approved');
    const pending = links.filter((link) => link.status !== 'approved');

    const children = await Promise.all(
      approved.map(async (link) => {
        const [student, school] = await Promise.all([
          pocketbaseClient.collection('st_students').getOne(link.student_id).catch(() => null),
          pocketbaseClient.collection('st_schools').getOne(link.school_id).catch(() => null),
        ]);
        if (!student || !school) return null;
        return {
          linkId: link.id,
          relationship: link.relationship,
          student: {
            id: student.id,
            name: student.name,
            class: student.class,
            admission_no: student.admission_no,
            lin: student.lin,
            enrollment_status: student.enrollment_status,
          },
          school: { id: school.id, name: school.name },
        };
      })
    );

    const pendingRows = await Promise.all(
      pending.map(async (link) => {
        const [student, school] = await Promise.all([
          pocketbaseClient.collection('st_students').getOne(link.student_id).catch(() => null),
          pocketbaseClient.collection('st_schools').getOne(link.school_id).catch(() => null),
        ]);
        return {
          id: link.id,
          status: link.status,
          note: link.note,
          student: student ? { id: student.id, name: student.name, class: student.class } : null,
          school: school ? { id: school.id, name: school.name } : null,
          created: link.created,
        };
      })
    );

    return res.json({
      parent: { id: req.parent.id, name: req.parent.name, email: req.parent.email },
      children: children.filter(Boolean),
      pending: pendingRows,
    });
  } catch (error) {
    logger.error('Failed to load parent children:', error);
    return res.status(500).json({ error: 'Could not load linked learners.' });
  }
});

parentRouter.get('/notifications', async (req, res) => {
  try {
    const notifications = await pocketbaseClient.collection('st_parent_notifications').getFullList({
      filter: pocketbaseClient.filter('parent_id = {:parentId}', { parentId: req.parent.id }),
      sort: '-created',
    });
    const visible = req.parent.notify_in_app === false ? [] : notifications;
    return res.json({
      notifications: visible.slice(0, 50).map((entry) => ({
        id: entry.id,
        type: entry.type,
        title: entry.title,
        body: entry.body,
        link: entry.link,
        student_id: entry.student_id,
        read_at: entry.read_at,
        created: entry.created,
      })),
      unread: visible.filter((entry) => !entry.read_at).length,
    });
  } catch (error) {
    logger.error('Failed to load parent notifications:', error);
    return res.status(500).json({ error: 'Could not load notifications.' });
  }
});

parentRouter.post('/notifications/:id/read', async (req, res) => {
  try {
    const notification = await pocketbaseClient.collection('st_parent_notifications').getOne(req.params.id);
    if (notification.parent_id !== req.parent.id) {
      return res.status(404).json({ error: 'Notification not found.' });
    }
    const updated = await pocketbaseClient.collection('st_parent_notifications').update(notification.id, {
      read_at: new Date().toISOString(),
    });
    return res.json({ success: true, id: updated.id, read_at: updated.read_at });
  } catch (error) {
    logger.error('Failed to mark parent notification read:', error);
    return res.status(500).json({ error: 'Could not update the notification.' });
  }
});

parentRouter.get('/child/:studentId/dashboard', async (req, res) => {
  const { studentId } = req.params;
  try {
    const link = await pocketbaseClient.collection('st_parent_links').getFirstListItem(
      pocketbaseClient.filter(
        'parent_id = {:parentId} && student_id = {:studentId} && status = "approved"',
        { parentId: req.parent.id, studentId }
      )
    ).catch(() => null);
    if (!link) return res.status(404).json({ error: 'This learner is not linked to your account.' });

    const student = await pocketbaseClient.collection('st_students').getOne(studentId);
    const school = await pocketbaseClient.collection('st_schools').getOne(link.school_id);

    const [reportCards, attendance, announcements] = await Promise.all([
      pocketbaseClient.collection('st_report_cards').getFullList({
        filter: pocketbaseClient.filter(
          'student_id = {:studentId} && published = true',
          { studentId }
        ),
        sort: '-published_at',
      }),
      pocketbaseClient.collection('st_attendance').getFullList({
        filter: pocketbaseClient.filter('school_id = {:schoolId} && student_id = {:studentId}', {
          schoolId: link.school_id,
          studentId,
        }),
        sort: '-date',
      }),
      pocketbaseClient.collection('st_announcements').getFullList({
        filter: pocketbaseClient.filter(
          'school_id = {:schoolId} && status = "published" && (audience = "all" || audience = "parents" || (audience = "class" && class = {:classLevel}))',
          { schoolId: link.school_id, classLevel: student.class }
        ),
        sort: '-published_at',
      }),
    ]);

    return res.json({
      student: {
        id: student.id,
        name: student.name,
        class: student.class,
        admission_no: student.admission_no,
        lin: student.lin,
        sex: student.sex,
        enrollment_status: student.enrollment_status,
      },
      school: {
        id: school.id,
        name: school.name,
        motto: school.motto,
        address: school.address,
        phone: school.phone,
      },
      reportCards: reportCards.map((card) => ({
        id: card.id,
        term: card.term,
        academic_year: card.academic_year,
        published_at: card.published_at,
        snapshot: card.snapshot,
      })),
      attendance: attendance.slice(0, 120).map((entry) => ({
        date: entry.date,
        status: entry.status,
      })),
      announcements: announcements.slice(0, 20).map((entry) => ({
        id: entry.id,
        title: entry.title,
        body: entry.body,
        audience: entry.audience,
        class: entry.class,
        published_at: entry.published_at,
      })),
    });
  } catch (error) {
    logger.error('Failed to load parent child dashboard:', error);
    return res.status(500).json({ error: 'Could not load the learner dashboard.' });
  }
});

export default parentRouter;
