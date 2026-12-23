import { test, expect } from '@playwright/test';

test('the privacy page says a directory photo can use the photo library', async ({ page }) => {
  const privacy = await page.goto('/privacy');
  expect(privacy?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Privacy policy' })).toBeVisible();
  await expect(
    page.getByText('The app asks for photo library access only when you replace a directory profile photo.')
  ).toBeVisible();
  await expect(page.getByText(/does not ask for your location, contacts, camera, or photo library/i)).toHaveCount(0);
});
