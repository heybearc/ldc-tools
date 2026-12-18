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

test('admin email uses Cloudigan Mail and no longer asks for a Gmail password', async ({ page }) => {
  await signIn(page);

  await page.goto('/admin/email');
  await expect(page.getByRole('heading', { name: 'Email Configuration' })).toBeVisible();
  await expect(page.getByText('LDC Tools sends mail through Cloudigan Mail.')).toBeVisible();
  await expect(page.getByText('Cloudigan Mail is ready')).toBeVisible();
  await expect(page.getByText('Gmail app passwords are no longer used.')).toBeVisible();
  await expect(page.getByText('From: LDC Tools <ldctools@cloudigan.com>')).toBeVisible();
  await expect(page.getByText('Reply-To: ldctools@cloudigan.com')).toBeVisible();
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Send Test Email' })).toBeVisible();

  const config = await page.request.get('/api/v1/admin/email/config');
  expect(config.ok()).toBeTruthy();
  const body = await config.json();
  expect(body.success).toBe(true);
  expect(body.config.provider).toBe('CLOUDIGAN_MAIL');
  expect(body.config.configured).toBe(true);
  expect(body.config.fromEmail).toBe('ldctools@cloudigan.com');
  expect(body.config.replyTo).toBe('ldctools@cloudigan.com');

  const save = await page.request.post('/api/v1/admin/email/config', {
    data: { provider: 'GMAIL', username: 'nobody@gmail.com' },
  });
  expect(save.status()).toBe(400);
  const saveBody = await save.json();
  expect(String(saveBody.message || '')).toContain('Cloudigan Mail');
});

test('a test message still skips an address that cannot receive mail', async ({ page }) => {
  await signIn(page);

  const skipped = await page.request.post('/api/v1/admin/email/test', {
    data: { testEmail: 'qa-crew@example.com' },
  });
  const skippedBody = await skipped.json();
  expect(skipped.ok(), String(skippedBody.message || '')).toBeTruthy();
  expect(skippedBody.success).toBe(true);
  expect(String(skippedBody.message || '')).toContain('cannot receive mail');
  expect(String(skippedBody.message || '')).not.toContain('sent successfully');
});

test('help and password reset both depend on the shared mailbox', async ({ page }) => {
  await signIn(page);

  await page.goto('/help/admin/email-config');
  await expect(page.getByText('Cloudigan Mail')).toBeVisible();
  await expect(page.getByText('Gmail app passwords are not used.')).toBeVisible();
  await expect(page.getByText('LDC Tools <ldctools@cloudigan.com>')).toBeVisible();
  await expect(page.getByText('ldctools@cloudigan.com', { exact: true })).toBeVisible();

  const reset = await page.request.post('/api/v1/auth/forgot-password', {
    data: { email: `release-mail-${Date.now()}@example.com` },
  });
  const resetBody = await reset.json();
  expect(reset.status(), String(resetBody.error || resetBody.message || '')).not.toBe(503);
  expect(String(resetBody.error || '')).not.toContain('Password reset email is not available');
});
