/**
 * End-to-end API bug sweep for the deployed environment.
 * Usage: node scripts/bug-sweep.mjs [baseUrl]
 * baseUrl defaults to http://127.0.0.1:3001 (API) for direct checks.
 */
const API = (process.argv[2] || 'http://127.0.0.1:3001').replace(/\/$/, '');
const PB = process.env.PB_URL || 'http://127.0.0.1:8090';
let failures = 0;
const check = (name, condition, detail = '') => {
  if (condition) console.log(`PASS ${name}`);
  else { failures += 1; console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`); }
};

async function login(collection, identity, password) {
  const response = await fetch(`${PB}/api/collections/${collection}/auth-with-password`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identity, password }),
  });
  if (!response.ok) throw new Error(`${collection} login failed: ${response.status}`);
  return response.json();
}

const staffHeader = (auth) => `Bearer ${Buffer.from(JSON.stringify({ token: auth.token, record: auth.record })).toString('base64')}`;

const director = await login('st_users', 'director@sankara.ug', 'admin123');
const teacher = await login('st_users', 'sarah@sankara.ug', 'sarah1234');
const parent = await login('st_parents', 'parent@sankara.ug', 'parent1234');

const directorHeaders = { Authorization: staffHeader(director) };
const teacherHeaders = { Authorization: staffHeader(teacher) };
const parentHeaders = { Authorization: `Bearer ${parent.token}` };

const analytics = await fetch(`${API}/analytics?days=30`, { headers: directorHeaders });
const analyticsBody = await analytics.json();
check('analytics director 200', analytics.status === 200, JSON.stringify(analyticsBody).slice(0, 200));
check('analytics has activity', Number(analyticsBody.activity?.lessons) > 0, JSON.stringify(analyticsBody.activity));
check('analytics trend length', analyticsBody.trend?.length === 30, String(analyticsBody.trend?.length));
check('analytics has school name', Boolean(analyticsBody.school?.name), JSON.stringify(analyticsBody.school));
check('analytics has class rows', analyticsBody.classes?.length > 0, String(analyticsBody.classes?.length));
check('analytics no NaN', !JSON.stringify(analyticsBody).includes('null%') && Number.isFinite(analyticsBody.adoption?.teacherAdoption));

const teacherAnalytics = await fetch(`${API}/analytics`, { headers: teacherHeaders });
check('teacher analytics forbidden', teacherAnalytics.status === 403, String(teacherAnalytics.status));

const invalidPeriod = await fetch(`${API}/analytics?days=999`, { headers: directorHeaders });
const invalidBody = await invalidPeriod.json();
check('invalid period falls back to 30', invalidPeriod.status === 200 && invalidBody.period?.days === 30, JSON.stringify(invalidBody.period));

const children = await fetch(`${API}/parent/children`, { headers: parentHeaders });
const childrenBody = await children.json();
check('parent children 200', children.status === 200, JSON.stringify(childrenBody).slice(0, 160));
check('parent has linked child', childrenBody.children?.length > 0, JSON.stringify(childrenBody.children));
const linkedId = childrenBody.children?.[0]?.student?.id;

const dashboard = await fetch(`${API}/parent/child/${linkedId}/dashboard`, { headers: parentHeaders });
const dashboardBody = await dashboard.json();
check('parent child dashboard 200', dashboard.status === 200, JSON.stringify(dashboardBody).slice(0, 160));
check('dashboard has report cards', dashboardBody.reportCards?.length > 0, String(dashboardBody.reportCards?.length));

const otherStudent = await fetch(`${API}/parent/child/does-not-exist/dashboard`, { headers: parentHeaders });
check('unlinked child rejected', [403, 404].includes(otherStudent.status), String(otherStudent.status));

const notifications = await fetch(`${API}/parent/notifications`, { headers: parentHeaders });
const notificationsBody = await notifications.json();
check('parent notifications 200', notifications.status === 200, JSON.stringify(notificationsBody).slice(0, 160));
check('notifications have unread count', Number.isInteger(notificationsBody.unread), String(notificationsBody.unread));

const badPrefs = await fetch(`${API}/parent/preferences`, {
  method: 'PATCH', headers: { ...parentHeaders, 'Content-Type': 'application/json' },
  body: JSON.stringify({ notify_sms: true, notify_email: true, notify_in_app: true, phone: '' }),
});
check('SMS without phone rejected', badPrefs.status === 422, String(badPrefs.status));

const goodPrefs = await fetch(`${API}/parent/preferences`, {
  method: 'PATCH', headers: { ...parentHeaders, 'Content-Type': 'application/json' },
  body: JSON.stringify({ notify_sms: false, notify_whatsapp: false, notify_email: true, notify_in_app: true, phone: '0717137153', whatsapp_number: '+256717137153' }),
});
check('valid parent preferences saved', goodPrefs.status === 200, String(goodPrefs.status));

const parentAnnouncement = await fetch(`${API}/parent/notifications`, { headers: parentHeaders });
check('parent notification fetch stable', parentAnnouncement.status === 200, String(parentAnnouncement.status));

const noConsentParent = await fetch(`${API}/parent/register`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'No Consent', email: 'no-consent@example.com', password: 'Test1234' }),
});
check('parent registration requires consent', noConsentParent.status === 422, String(noConsentParent.status));

const noConsentSchool = await fetch(`${API}/signup/school`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ schoolName: 'No Consent School', schoolEmail: 'school@example.com', directorName: 'Director', directorEmail: 'director@example.com', password: 'Test1234' }),
});
check('school signup requires consent', noConsentSchool.status === 422, String(noConsentSchool.status));

// Public portal: first published card should resolve.
const cards = await fetch(`${PB}/api/collections/st_report_cards/records?perPage=1&filter=${encodeURIComponent('published=true')}`, { headers: { Authorization: director.token } });
const cardBody = await cards.json();
const card = cardBody.items?.[0];
if (card?.portal_token) {
  const portal = await fetch(`${API}/portal/report-card/${card.portal_token}`);
  check('public report card 200', portal.status === 200, String(portal.status));
}

console.log(failures === 0 ? '\nBUG SWEEP: PASS' : `\nBUG SWEEP: ${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
