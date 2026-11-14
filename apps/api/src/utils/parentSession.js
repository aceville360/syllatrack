import Pocketbase from 'pocketbase';

const POCKETBASE_HOST = 'http://localhost:8090';

const bearerToken = (authorization = '') => {
  const value = String(authorization || '');
  return value.startsWith('Bearer ') ? value.slice(7).trim() : '';
};

// Validates a parent access token without trusting any client-supplied parent
// id or school id.
export async function verifyParentToken(authorization) {
  const token = bearerToken(authorization);
  if (!token) throw new Error('Missing parent session');

  const client = new Pocketbase(POCKETBASE_HOST);
  client.autoCancellation(false);
  client.authStore.save(token, null);
  const auth = await client.collection('st_parents').authRefresh();
  if (!auth?.record?.id) throw new Error('Invalid parent session');
  return auth.record;
}

export default verifyParentToken;
