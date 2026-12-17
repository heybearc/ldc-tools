import { test, expect, type Page } from '@playwright/test';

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

type Channel = {
  id: string;
  kind?: string;
  title?: string;
  unread?: number;
  latest?: { body?: string; createdAt?: string } | null;
};

test('the open thread includes the newest message, and the phone list reports that chat', async ({ page, request }) => {
  test.setTimeout(60_000);
  await signIn(page);

  await page.goto('/help/chat');
  await expect(page.getByText('conversation list fills the screen')).toBeVisible();

  const web = await page.request.get('/api/v1/chat');
  expect(web.ok()).toBeTruthy();
  const webBody = await web.json();
  const team = (webBody.channels || []).find((channel: Channel) => channel.kind === 'TEAM' || channel.title === 'Team chat');
  expect(team?.id).toBeTruthy();

  const thread = await page.request.get(`/api/v1/chat/channels/${team.id}/messages`);
  expect(thread.ok()).toBeTruthy();
  const messages: Array<{ createdAt?: string; body?: string }> = (await thread.json()).messages || [];
  const stamps = messages.map((message) => message.createdAt || '');
  const ordered = [...stamps].sort();
  expect(stamps).toEqual(ordered);

  if (team.latest?.createdAt) {
    expect(messages.length).toBeGreaterThan(0);
    expect(messages[messages.length - 1].createdAt).toBe(team.latest.createdAt);
    expect(messages[messages.length - 1].body).toBe(team.latest.body);
  } else {
    expect(messages).toEqual([]);
  }

  const signedIn = await request.post('/api/v1/auth/mobile', { data: TEST_USER });
  expect(signedIn.ok()).toBeTruthy();
  const session = await signedIn.json();
  const mobile = await request.get('/api/v1/mobile/chat', {
    headers: { Authorization: `Bearer ${session.token}` },
  });
  expect(mobile.ok()).toBeTruthy();
  const mobileBody = await mobile.json();
  const mobileTeam = (mobileBody.channels || []).find((channel: Channel) => channel.id === team.id);
  expect(mobileTeam?.title).toBe('Team chat');
  expect(typeof mobileTeam?.unread).toBe('number');
  expect(mobileTeam?.latest?.createdAt || null).toBe(team.latest?.createdAt || null);
  expect(mobileTeam?.latest?.body || null).toBe(team.latest?.body || null);
});
