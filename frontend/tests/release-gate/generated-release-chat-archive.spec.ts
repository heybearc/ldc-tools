import { test, expect, type Page } from '@playwright/test';
import './cleanup-release-checks';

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

async function ensureGroup(page: Page) {
  const probe = await page.request.get('/api/v1/chat');
  if (probe.status() !== 403) return probe;
  const groups = await page.request.get('/api/v1/construction-groups');
  expect(groups.ok()).toBeTruthy();
  const body = await groups.json();
  const constructionGroups = body.constructionGroups || [];
  const group = constructionGroups.find((item: { code?: string }) => item.code?.includes('01.12')) || constructionGroups[0];
  expect(group?.id).toBeTruthy();
  const filtered = await page.request.post('/api/v1/user/set-cg-filter', {
    data: { constructionGroupId: group.id },
  });
  expect(filtered.ok()).toBeTruthy();
  return page.request.get('/api/v1/chat');
}

test('a chat can be archived and restored without deleting it', async ({ page, request }) => {
  await signIn(page);
  const chat = await ensureGroup(page);
  expect(chat.ok()).toBeTruthy();
  const inbox = await chat.json();
  const team = (inbox.channels || []).find((channel: { kind?: string }) => channel.kind === 'TEAM');
  expect(team?.id).toBeTruthy();

  const anonymous = await request.delete(`/api/v1/chat/channels/${team.id}`);
  expect(anonymous.status()).toBe(401);

  try {
    const archived = await page.request.post(`/api/v1/chat/channels/${team.id}/archive`);
    expect(archived.ok()).toBeTruthy();

    const hidden = await page.request.get('/api/v1/chat');
    expect(hidden.ok()).toBeTruthy();
    const hiddenBody = await hidden.json();
    const hiddenTeam = (hiddenBody.channels || []).find((channel: { id?: string }) => channel.id === team.id);
    expect(hiddenTeam?.archived).toBe(true);

    await page.goto('/chat');
    await expect(page.getByRole('heading', { name: 'Chat', exact: true })).toBeVisible();
    await page.getByRole('button', { name: /^Archive/ }).first().click();
    await expect(page.getByRole('button', { name: 'Active chats' })).toBeVisible();
    const teamRow = page.locator('ul > li').filter({ hasText: 'Team chat' }).first();
    const session = await page.request.get('/api/auth/session');
    expect(session.ok()).toBeTruthy();
    const sessionBody = await session.json();
    const myName = sessionBody.user?.name || '';
    const restore = hiddenBody.canManage && myName
      ? teamRow.locator('li').filter({ hasText: `Archived by ${myName}` }).getByRole('button', { name: 'Restore' })
      : teamRow.getByRole('button', { name: 'Restore' }).first();
    await expect(restore).toBeVisible();

    if (hiddenBody.canManage) {
      const managed = await page.request.get('/api/v1/chat/archive');
      expect(managed.ok()).toBeTruthy();
      const archiveBody = await managed.json();
      expect((archiveBody.archives || []).some((item: { channelId?: string }) => item.channelId === team.id)).toBe(true);
      const missing = await page.request.delete('/api/v1/chat/channels/not-a-real-chat');
      expect(missing.status()).toBe(404);
    } else {
      const blocked = await page.request.delete(`/api/v1/chat/channels/${team.id}`);
      expect(blocked.status()).toBe(403);
      const managed = await page.request.get('/api/v1/chat/archive');
      expect(managed.status()).toBe(403);
    }

    await restore.click();
    await expect.poll(async () => {
      const restored = await page.request.get('/api/v1/chat');
      const body = await restored.json();
      const row = (body.channels || []).find((channel: { id?: string }) => channel.id === team.id);
      return row?.archived === false;
    }).toBe(true);
  } finally {
    await page.request.delete(`/api/v1/chat/channels/${team.id}/archive`);
  }
});

test('a process task can hold screenshots before it is saved', async ({ page }) => {
  await signIn(page);
  await ensureGroup(page);
  await page.goto('/processes');
  await expect(page.getByRole('heading', { name: 'Processes' })).toBeVisible();
  const add = page.getByRole('button', { name: 'Add process' });
  if (await add.count() === 0) {
    test.skip();
  }
  await add.click();
  await expect(page.getByText('Screenshots', { exact: true })).toBeVisible();
  await expect(page.getByText('Choose a picture')).toBeVisible();
  await expect(page.getByText('Or paste one into this task.')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByText('Screenshots', { exact: true })).toHaveCount(0);
});
