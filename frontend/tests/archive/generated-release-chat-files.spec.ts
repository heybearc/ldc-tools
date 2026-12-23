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

async function ensureGroup(page: Page) {
  const probe = await page.request.get('/api/v1/chat');
  if (probe.status() !== 403) return;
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
}

test('chat keeps the conversation list beside the thread and searches GIFs', async ({ page }) => {
  await signIn(page);
  await ensureGroup(page);
  await page.goto('/chat');
  await expect(page.getByRole('heading', { name: 'Chat', exact: true })).toBeVisible();
  await expect(page.getByLabel('Search conversations')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add a GIF' })).toBeEnabled();
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Add a GIF' }).click();
  await expect(page.getByLabel('Search GIFs')).toBeVisible();
});

test('an uploaded reference file stays behind sign-in', async ({ page, request }) => {
  await signIn(page);
  await ensureGroup(page);
  const listed = await page.request.get('/api/v1/references');
  expect(listed.ok()).toBeTruthy();
  const references = await listed.json();
  test.skip(!references.canManage, 'This account cannot add a reference');

  const title = `Release check stored file ${Date.now()}`;
  const created = await page.request.post('/api/v1/references/files', {
    data: {
      title,
      fileName: 'release-check.txt',
      dataUrl: 'data:text/plain;base64,SGVsbG8=',
      category: 'Release check',
    },
  });
  expect(created.status()).toBe(201);
  const link = (await created.json()).link;
  const id = link?.id as string;
  const url = link?.url as string;
  expect(id).toBeTruthy();
  expect(url).toMatch(/^\/api\/v1\/reference-files\/[a-z0-9]+$/i);

  try {
    const locked = await request.get(url, { maxRedirects: 0 });
    expect(locked.ok()).toBeFalsy();
    const opened = await page.request.get(url);
    expect(opened.ok()).toBeTruthy();
    expect(opened.headers()['content-type'] || '').toContain('text/plain');
    await page.goto('/references');
    await expect(page.getByRole('link', { name: title })).toBeVisible();
    await expect(page.getByText('Stored file').first()).toBeVisible();
  } finally {
    const removed = await page.request.delete(`/api/v1/references/${id}`);
    expect(removed.ok()).toBeTruthy();
  }
});
