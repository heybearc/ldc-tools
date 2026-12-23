import { test, expect, type Page } from '@playwright/test';
import { removeReleaseChecks } from '../release-gate/cleanup-release-checks';

const TEST_USER = {
  email: process.env.TEST_USER_EMAIL || 'admin@test.com',
  password: process.env.TEST_USER_PASSWORD || 'admin123',
};

async function signIn(page: Page) {
  await page.goto('/auth/signin');
  await page.fill('input[name="email"]', TEST_USER.email);
  await page.fill('input[name="password"]', TEST_USER.password);
  await page.click('button[type="submit"]');
  await page.waitForURL((url) => !url.pathname.startsWith('/auth/signin'), { timeout: 15000 });
}

test('personnel can add phone work and a process, then see it assigned and finished', async ({ page, request }) => {
  test.setTimeout(60_000);
  const denied = await request.post('/api/v1/mobile/work', {
    data: { title: 'Release check unsigned', detail: 'Should be refused.', timingKind: 'NONE' },
  });
  expect(denied.status()).toBe(401);

  await signIn(page);
  await removeReleaseChecks(page);

  const signedIn = await request.post('/api/v1/auth/mobile', { data: TEST_USER });
  expect(signedIn.ok()).toBeTruthy();
  const session = await signedIn.json();
  const headers = { Authorization: `Bearer ${session.token}` };

  const home = await request.get('/api/v1/mobile/home', { headers });
  expect(home.ok()).toBeTruthy();
  const before = await home.json();
  expect(before.canAssign).toBe(true);
  expect(Array.isArray(before.assigned)).toBe(true);
  expect(Array.isArray(before.closed)).toBe(true);

  const stamp = Date.now();
  const title = `Release check mobile assign ${stamp}`;
  const created = await request.post('/api/v1/mobile/work', {
    headers,
    data: {
      title,
      detail: 'Release check for the phone work list.',
      timingKind: 'NONE',
      claimable: false,
      assigneeIds: [session.user.id],
    },
  });
  expect(created.status()).toBe(201);
  const item = await created.json();

  const listed = await request.get('/api/v1/mobile/home', { headers });
  expect(listed.ok()).toBeTruthy();
  const openBody = await listed.json();
  const openRow = (openBody.assigned || []).find((row: { id?: string }) => row.id === item.id);
  expect(openRow?.title).toBe(title);
  expect(typeof openRow.assignee).toBe('string');
  expect(openRow.assignee.length).toBeGreaterThan(0);
  expect((openBody.closed || []).some((row: { id?: string }) => row.id === item.id)).toBe(false);

  const started = await request.patch(`/api/v1/mobile/work/${item.id}`, {
    headers,
    data: { start: true },
  });
  expect(started.ok()).toBeTruthy();
  const finished = await request.patch(`/api/v1/mobile/work/${item.id}`, {
    headers,
    data: { status: 'DONE' },
  });
  expect(finished.ok()).toBeTruthy();

  const after = await request.get('/api/v1/mobile/home', { headers });
  expect(after.ok()).toBeTruthy();
  const afterBody = await after.json();
  expect((afterBody.assigned || []).some((row: { id?: string }) => row.id === item.id)).toBe(false);
  const closedRow = (afterBody.closed || []).find((row: { id?: string; title?: string }) => row.id === item.id);
  expect(closedRow?.title).toBe(title);

  const process = await request.post('/api/v1/mobile/processes', {
    headers,
    data: {
      name: `Release check mobile process ${stamp}`,
      appliesTo: 'TEAM',
      cadence: 'ONCE',
      steps: [{ title: 'Release check task', detail: 'One task', explanation: '', referenceUrl: '' }],
    },
  });
  expect(process.status()).toBe(201);

  const incomplete = await request.post('/api/v1/mobile/work', {
    headers,
    data: { title: '', detail: '', timingKind: 'NONE' },
  });
  expect(incomplete.status()).toBe(400);

  await removeReleaseChecks(page);
});
