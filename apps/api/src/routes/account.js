import { Router } from 'express';
import Pocketbase from 'pocketbase';
import pocketbaseClient from '../utils/pocketbaseClient.js';
import { verifySessionToken } from '../utils/pocketbaseSession.js';
import logger from '../utils/logger.js';

const POCKETBASE_HOST = 'http://localhost:8090';

const accountRouter = Router();

// Changes the signed-in user's password after verifying the current one. Uses
// the superuser PocketBase client for the write because regular auth records are
// not allowed to update their own password through the records API.
accountRouter.post('/change-password', async (req, res) => {
  let record;
  try {
    record = await verifySessionToken(req.headers.authorization);
  } catch {
    return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
  }

  const { currentPassword, newPassword } = req.body || {};

  if (typeof currentPassword !== 'string' || currentPassword.length === 0) {
    return res.status(422).json({ error: 'Enter your current password.' });
  }
  if (
    typeof newPassword !== 'string' ||
    newPassword.length < 8 ||
    !/[A-Za-z]/.test(newPassword) ||
    !/\d/.test(newPassword)
  ) {
    return res
      .status(422)
      .json({ error: 'Use at least 8 characters with a letter and a number.' });
  }

  const verifier = new Pocketbase(POCKETBASE_HOST);
  verifier.autoCancellation(false);

  try {
    await verifier.collection('st_users').authWithPassword(record.email, currentPassword, {
      $autoCancel: false,
    });
  } catch {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }

  try {
    await pocketbaseClient.collection('st_users').update(
      record.id,
      { password: newPassword, passwordConfirm: newPassword },
      { $autoCancel: false }
    );

    logger.info(`Password changed for user ${record.id}`);
    return res.json({ success: true });
  } catch (error) {
    logger.error('Failed to change password:', error);
    return res.status(500).json({ error: 'Could not update the password. Please try again.' });
  }
});

export default accountRouter;
