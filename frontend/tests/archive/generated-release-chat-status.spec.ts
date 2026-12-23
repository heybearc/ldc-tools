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

test('chat status follows a started task, and the phone lists unassigned group work', async ({ page, request }) => {
  test.setTimeout(60_000);
  await signIn(page);
  await removeReleaseChecks(page);

  const signedIn = await request.post('/api/v1/auth/mobile', { data: TEST_USER });
  expect(signedIn.ok()).toBeTruthy();
  const session = await signedIn.json();
  const headers = { Authorization: `Bearer ${session.token}` };

  const tooLong = await page.request.post('/api/v1/chat/presence', {
    data: { choice: 'BUSY', message: 'x'.repeat(81) },
  });
  expect(tooLong.status()).toBe(400);

  const busy = await page.request.post('/api/v1/chat/presence', {
    data: { choice: 'BUSY', message: 'QA on a roof' },
  });
  expect(busy.ok()).toBeTruthy();
  const busyBody = await busy.json();
  expect(busyBody.state).toBe('BUSY');
  expect(busyBody.message).toBe('QA on a roof');

  const automatic = await page.request.post('/api/v1/chat/presence', {
    data: { choice: 'AUTO', message: '' },
  });
  expect(automatic.ok()).toBeTruthy();
  expect((await automatic.json()).choice).toBe('AUTO');

  const stamp = Date.now();
  const title = `Release check group open ${stamp}`;
  const created = await request.post('/api/v1/mobile/work', {
    headers,
    data: {
      title,
      detail: 'Release check for unassigned group work.',
      timingKind: 'NONE',
      claimable: false,
      assigneeIds: [],
    },
  });
  expect(created.status()).toBe(201);
  const item = await created.json();

  const home = await request.get('/api/v1/mobile/home', { headers });
  expect(home.ok()).toBeTruthy();
  const homeBody = await home.json();
  const openRow = (homeBody.groupOpen || []).find((row: { id?: string }) => row.id === item.id);
  expect(openRow?.title).toBe(title);
  expect(openRow?.unassigned).toBe(true);
  expect(openRow?.helpRequested).toBe(false);
  expect((homeBody.assigned || []).some((row: { id?: string }) => row.id === item.id)).toBe(false);

  const help = await request.post(`/api/v1/mobile/work/${item.id}/notes`, {
    headers,
    data: { kind: 'HELP', body: `QA help ${stamp}`, email: false },
  });
  expect(help.status()).toBe(201);
  const detail = await request.get(`/api/v1/mobile/work/${item.id}`, { headers });
  expect(detail.ok()).toBeTruthy();
  const detailBody = await detail.json();
  const note = (detailBody.notes || []).find((row: { body?: string }) => row.body === `QA help ${stamp}`);
  expect(note?.kind).toBe('HELP');

  const resolved = await request.patch(`/api/v1/mobile/work/${item.id}/notes/${note.id}`, {
    headers,
    data: { resolved: true },
  });
  expect(resolved.ok()).toBeTruthy();

  const mine = await request.post('/api/v1/mobile/work', {
    headers,
    data: {
      title: `Release check working ${stamp}`,
      detail: 'Release check for working status.',
      timingKind: 'NONE',
      claimable: false,
      assigneeIds: [session.user.id],
    },
  });
  expect(mine.status()).toBe(201);
  const mineItem = await mine.json();
  const started = await request.patch(`/api/v1/mobile/work/${mineItem.id}`, {
    headers,
    data: { start: true },
  });
  expect(started.ok()).toBeTruthy();

  const chat = await page.request.get('/api/v1/chat');
  expect(chat.ok()).toBeTruthy();
  const inbox = await chat.json();
  expect(inbox.self?.state).toBe('WORKING');

  await page.goto('/chat');
  await expect(page.getByRole('button', { name: 'Working' })).toBeVisible();

  await removeReleaseChecks(page);
});
