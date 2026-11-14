import { Buffer } from 'node:buffer';
import Pocketbase from 'pocketbase';

const POCKETBASE_HOST = 'http://localhost:8090';

class SessionError extends Error {
  constructor(message = 'Your session has expired. Please sign in again.') {
    super(message);
    this.name = 'SessionError';
    this.status = 401;
  }
}

// Verifies the base64-encoded PocketBase auth payload used by the web client
// and returns the refreshed auth record. Unlike the chat middleware this does
// not require a verified email: password changes must work before verification.
export async function verifySessionToken(authorizationHeader) {
  const token = authorizationHeader?.split(' ')?.[1];
  if (!token) throw new SessionError();

  let decoded;
  try {
    decoded = JSON.parse(Buffer.from(token, 'base64').toString('utf-8'));
  } catch {
    throw new SessionError();
  }

  if (!decoded?.token || !decoded?.record) throw new SessionError();

  const client = new Pocketbase(POCKETBASE_HOST);
  client.autoCancellation(false);
  client.authStore.save(decoded.token, decoded.record);

  try {
    const refreshed = await client
      .collection(decoded.record.collectionName || 'st_users')
      .authRefresh({ $autoCancel: false });
    return refreshed.record;
  } catch {
    throw new SessionError();
  }
}

export { SessionError };
