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

test('editing work on My Work stays on My Work after save and cancel', async ({ page }) => {
  test.setTimeout(60_000);
  await signIn(page);

  const listed = await page.request.get('/api/v1/work-items');
  expect(listed.ok()).toBeTruthy();
  const body = await listed.json();
  expect(body.currentUserId).toBeTruthy();

  const stamp = Date.now();
  const title = `Release check my work edit ${stamp}`;
  const created = await page.request.post('/api/v1/work-items', {
    data: {
      title,
      detail: 'Release check that My Work edit stays on this page.',
      timingKind: 'NONE',
      claimable: false,
      assigneeIds: [body.currentUserId],
    },
  });
  expect(created.status()).toBe(201);

  await page.goto('/my-work');
  const row = page.locator('article').filter({ hasText: title });
  await expect(row.getByRole('heading', { name: title })).toBeVisible();
  await row.getByRole('button', { name: 'Edit' }).click();

  await expect(page).toHaveURL(/\/my-work$/);
  const form = page.locator('#work-form');
  await expect(form.getByRole('heading', { name: 'Edit work' })).toBeVisible();
  await form.getByRole('button', { name: 'Cancel' }).click();
  await expect(form).toHaveCount(0);
  await expect(page).toHaveURL(/\/my-work$/);
  await expect(page.getByRole('heading', { name: 'My Work', exact: true })).toBeVisible();

  await row.getByRole('button', { name: 'Edit' }).click();
  const updatedTitle = `Release check my work edited ${stamp}`;
  await form.locator('input').first().fill(updatedTitle);
  const saved = page.waitForResponse((response) =>
    response.url().includes('/api/v1/work-items/') && response.request().method() === 'PATCH' && response.ok(),
  );
  await form.getByRole('button', { name: 'Save changes' }).click();
  await saved;

  await expect(page).toHaveURL(/\/my-work$/);
  await expect(form).toHaveCount(0);
  await expect(page.getByRole('heading', { name: updatedTitle })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Work', exact: true })).toHaveCount(0);

  await removeReleaseChecks(page);
});
