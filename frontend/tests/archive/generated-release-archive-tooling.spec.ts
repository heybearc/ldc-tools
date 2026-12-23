import { test, expect } from '@playwright/test';

const TEST_USER = {
  email: process.env.TEST_USER_EMAIL || 'admin@test.com',
  password: process.env.TEST_USER_PASSWORD || 'admin123',
};

test('archive tooling release still serves the phone assignment lists', async ({ request }) => {
  test.setTimeout(30_000);

  const denied = await request.post('/api/v1/mobile/work', {
    data: { title: 'Release check unsigned', detail: 'Should be refused.', timingKind: 'NONE' },
  });
  expect(denied.status()).toBe(401);

  const signedIn = await request.post('/api/v1/auth/mobile', { data: TEST_USER });
  expect(signedIn.ok()).toBeTruthy();
  const session = await signedIn.json();

  const home = await request.get('/api/v1/mobile/home', {
    headers: { Authorization: `Bearer ${session.token}` },
  });
  expect(home.ok()).toBeTruthy();
  const body = await home.json();
  expect(Array.isArray(body.assigned)).toBe(true);
  expect(Array.isArray(body.closed)).toBe(true);
});
