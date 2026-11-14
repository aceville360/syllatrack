import PocketBase, { LocalAuthStore } from 'pocketbase';

// Separate auth store so a parent session never overwrites a staff session in
// the same browser.
const parentPocketbase = new PocketBase(
  '/hcgi/platform',
  new LocalAuthStore('syllatrack_parent_auth')
);

parentPocketbase.autoCancellation(false);

export default parentPocketbase;
export { parentPocketbase };
