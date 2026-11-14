import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import pocketbaseClient from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';

const signupRouter = Router();

// Public self-serve signup is limited per IP; email verification is required
// before the account can sign in.
const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many signup attempts. Try again later.' },
  validate: { trustProxy: false },
});

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const clean = (value, max = 200) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

signupRouter.post('/school', signupLimiter, async (req, res) => {
  const body = req.body || {};

  const schoolName = clean(body.schoolName, 160);
  const schoolEmail = clean(body.schoolEmail, 160).toLowerCase();
  const directorName = clean(body.directorName, 160);
  const directorEmail = clean(body.directorEmail, 160).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const country = clean(body.country, 80);
  const district = clean(body.district, 80);

  if (!schoolName) {
    return res.status(422).json({ error: 'Enter your school name.' });
  }
  if (!EMAIL_PATTERN.test(schoolEmail)) {
    return res.status(422).json({ error: 'Enter a valid school email address.' });
  }
  if (!directorName) {
    return res.status(422).json({ error: 'Enter the director’s name.' });
  }
  if (!EMAIL_PATTERN.test(directorEmail)) {
    return res.status(422).json({ error: 'Enter a valid email address for the director.' });
  }
  if (body.termsAccepted !== true) {
    return res.status(422).json({ error: 'Accept the Terms of Service and Privacy Policy to continue.' });
  }
  if (
    password.length < 8 ||
    !/[A-Za-z]/.test(password) ||
    !/\d/.test(password)
  ) {
    return res
      .status(422)
      .json({ error: 'Use at least 8 characters with a letter and a number.' });
  }

  try {
    const existing = await pocketbaseClient
      .collection('st_users')
      .getFirstListItem(
        pocketbaseClient.filter('email = {:email}', { email: directorEmail })
      )
      .catch((error) => {
        if (error?.status === 404) return null;
        throw error;
      });

    if (existing) {
      return res.status(409).json({
        error: 'An account with this email already exists. Sign in or reset the password.',
      });
    }
  } catch (error) {
    logger.error('Signup email check failed:', error);
    return res.status(500).json({ error: 'Could not start registration. Please try again.' });
  }

  let user = null;
  let school = null;

  try {
    user = await pocketbaseClient.collection('st_users').create({
      email: directorEmail,
      password,
      passwordConfirm: password,
      name: directorName,
      role: 'director',
      school_id: 'pending_setup',
      terms_accepted_at: new Date().toISOString(),
      active: true,
      verified: false,
      emailVisibility: false,
    });

    school = await pocketbaseClient.collection('st_schools').create({
      name: schoolName,
      email: schoolEmail,
      country,
      district,
      primary_color: '#2563eb',
      secondary_color: '#0f172a',
      motto: '',
      created_by: user.id,
    });

    await pocketbaseClient.collection('st_users').update(user.id, { school_id: school.id });

    // Default class ladder; the setup wizard can refine branding and calendar.
    await Promise.all(
      ['P4', 'P5', 'P6', 'P7'].map((className) =>
        pocketbaseClient
          .collection('st_classes')
          .create({ name: className, school_id: school.id })
          .catch((error) => {
            logger.warn(`Could not create default class ${className}: ${error.message}`);
          })
      )
    );

    logger.info(`School registered: ${school.id} (director ${user.id})`);

    return res.status(201).json({
      success: true,
      email: directorEmail,
      schoolId: school.id,
      message: 'Check your email to verify the account before signing in.',
    });
  } catch (error) {
    logger.error('School registration failed:', error);

    // Roll back partial registrations so the email can be retried.
    try {
      if (school) await pocketbaseClient.collection('st_schools').delete(school.id);
    } catch (cleanupError) {
      logger.warn(`Could not roll back school ${school?.id}: ${cleanupError.message}`);
    }
    try {
      if (user) await pocketbaseClient.collection('st_users').delete(user.id);
    } catch (cleanupError) {
      logger.warn(`Could not roll back user ${user?.id}: ${cleanupError.message}`);
    }

    return res.status(500).json({ error: 'Could not create the school. Please try again.' });
  }
});

export default signupRouter;
