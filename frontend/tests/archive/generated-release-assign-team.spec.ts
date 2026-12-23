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

test('assign to lists the whole personnel team in a scrollable search', async ({ page }) => {
  await signIn(page);

  let probe = await page.request.get('/api/v1/work-items');
  if (probe.status() === 403) {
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
    probe = await page.request.get('/api/v1/work-items');
  }
  expect(probe.ok()).toBeTruthy();
  const list = await probe.json();
  expect(list.canAssign).toBe(true);
  const teammates: Array<{ id: string; name: string | null; email: string }> = list.teammates || [];
  expect(teammates.length).toBeGreaterThan(0);

  await page.goto('/work');
  await page.getByRole('button', { name: 'Add work' }).click();
  const form = page.locator('#work-form');
  await form.getByRole('button', { name: 'Unassigned' }).click();
  const finder = form.getByPlaceholder('Find a person');
  await expect(finder).toBeVisible();
  const options = form.getByRole('listbox').getByRole('option');
  await expect(options).toHaveCount(teammates.length + 1);

  const person = teammates.find((candidate) => candidate.name) || teammates[0];
  const label = person.name || person.email;
  await finder.fill(label);
  const matched = teammates.filter((candidate) => `${candidate.name || ''} ${candidate.email}`.toLowerCase().includes(label.toLowerCase()));
  await expect(form.getByRole('option', { name: label, exact: true })).toHaveCount(matched.filter((candidate) => (candidate.name || candidate.email) === label).length);
  await expect(form.getByRole('option', { name: 'Unassigned', exact: true })).toBeVisible();
  await expect(options).toHaveCount(matched.length + 1);
});
