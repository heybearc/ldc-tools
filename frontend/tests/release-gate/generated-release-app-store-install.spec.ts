import { test, expect, type Page } from '@playwright/test';
import './cleanup-release-checks';

const TEST_USER = {
  email: process.env.TEST_USER_EMAIL || 'admin@test.com',
  password: process.env.TEST_USER_PASSWORD || 'admin123',
};

const APP_STORE_URL = 'https://apps.apple.com/us/app/ldc-tools/id6830767824';
const PLAY_URL = 'https://play.google.com/apps/test/com.ldctools.mobile/23';

async function signIn(page: Page) {
  await page.goto('/auth/signin');
  await page.fill('input[name="email"]', TEST_USER.email);
  await page.fill('input[name="password"]', TEST_USER.password);
  await page.click('button[type="submit"]');
  await page.waitForURL((url) => !url.pathname.startsWith('/auth/signin'), { timeout: 15000 });
}

test('the mobile install page stays behind sign-in', async ({ page }) => {
  await page.goto('/mobile');
  await expect(page).toHaveURL(/\/auth\/signin\?callbackUrl=%2Fmobile/);
});

test('a signed-out visitor can download the iPhone app from the site', async ({ page }) => {
  await page.goto('/auth/signin');
  const signInStore = page.getByRole('link', { name: 'Download on the App Store' });
  await expect(signInStore).toHaveAttribute('href', APP_STORE_URL);

  await page.goto('/support');
  const supportStore = page.getByRole('link', { name: 'Download on the App Store' });
  await expect(supportStore).toHaveAttribute('href', APP_STORE_URL);
});

test('a signed-in user gets the unlisted App Store install link', async ({ page }) => {
  await signIn(page);
  await page.goto('/mobile');
  await expect(page.getByRole('heading', { name: 'Mobile app', exact: true })).toBeVisible();
  await expect(page.getByText('Install LDC Tools from the App Store.')).toBeVisible();
  await expect(page.getByText('TestFlight')).toHaveCount(0);

  const appStore = page.getByRole('link', { name: 'Download on the App Store' });
  const play = page.getByRole('link', { name: 'Get it on Google Play' });
  await expect(appStore.first()).toHaveAttribute('href', APP_STORE_URL);
  await expect(play.first()).toHaveAttribute('href', PLAY_URL);
  await expect(appStore).toHaveCount(2);
  await expect(play).toHaveCount(2);

  await page.goto('/help/mobile');
  await expect(page.getByText('choose Download on the App Store, then install LDC Tools.')).toBeVisible();
  await expect(page.getByText('TestFlight')).toHaveCount(0);
});
