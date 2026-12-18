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

test('email test sends through Cloudigan Mail without a Gmail app password', async ({ page }) => {
  await signIn(page);

  const response = await page.request.post('/api/v1/admin/email/test', {
    data: { testEmail: TEST_USER.email },
  });
  const body = await response.json();
  const message = String(body.message || '');

  expect(message).not.toContain('app password is missing');
  expect(message).not.toContain('Missing credentials');
  expect(message).not.toContain('Gmail');
  expect(response.ok(), message).toBeTruthy();
  expect(body.success).toBe(true);
});
