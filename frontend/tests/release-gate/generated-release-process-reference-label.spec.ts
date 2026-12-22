import { test, expect, type Page } from '@playwright/test';
import { removeReleaseChecks, revealWork } from './cleanup-release-checks';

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

test('a process task can name the text shown on its reference link', async ({ page }) => {
  test.setTimeout(60_000);
  await signIn(page);

  let list = await page.request.get('/api/v1/processes');
  if (list.status() === 403) {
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
    list = await page.request.get('/api/v1/processes');
  }

  expect(list.ok()).toBeTruthy();
  const processes = await list.json();
  if (!processes.canPost) {
    test.skip(true, 'This account cannot add a process');
  }

  await page.goto('/help/processes');
  await expect(page.getByText('Text to display is the name shown on that link')).toBeVisible();

  const stamp = Date.now();
  const name = `Release check process link ${stamp}`;
  const title = `Go to BA and navigate to our Personnel Project ${stamp}`;
  const label = `Personnel Project ${stamp}`;
  const url = 'https://example.com/personnel-project';

  await page.goto('/processes');
  await page.getByRole('button', { name: 'Add process' }).click();
  await page.getByLabel('Name').fill(name);
  await page.getByPlaceholder('Open the project roster').fill(title);
  await page.getByLabel('Reference link').fill(url);
  await page.getByLabel('Text to display').fill(label);
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();

  const card = page.locator('article').filter({ has: page.getByRole('heading', { name, exact: true }) });
  const previewLink = card.getByRole('link', { name: label, exact: true });
  await expect(previewLink).toBeVisible();
  await expect(previewLink).toHaveAttribute('href', url);
  await expect(card.getByText(title, { exact: false })).toBeVisible();
  await expect(card.getByRole('link', { name: 'Reference', exact: true })).toHaveCount(0);

  const createdList = await page.request.get('/api/v1/processes');
  expect(createdList.ok()).toBeTruthy();
  const created = ((await createdList.json()).templates || []).find((template: { name: string }) => template.name === name);
  expect(created?.id).toBeTruthy();
  expect(created.steps?.[0]?.referenceUrl).toBe(url);
  expect(created.steps?.[0]?.referenceLabel).toBe(label);

  const published = await page.request.post(`/api/v1/processes/${created.id}/publish`, { data: { publish: true } });
  expect(published.ok()).toBeTruthy();
  const started = await page.request.post(`/api/v1/processes/${created.id}/start`, { data: {} });
  expect(started.status()).toBe(201);
  const run = await started.json();
  expect(run.item.steps?.[0]?.referenceLabel).toBe(label);

  const work = await page.request.get('/api/v1/work-items');
  expect(work.ok()).toBeTruthy();
  const item = ((await work.json()).items || []).find((row: { id: string }) => row.id === run.item.id);
  expect(item?.steps?.[0]?.referenceLabel).toBe(label);

  await revealWork(page, name);
  const processRow = page.locator(`article[data-work-id="${run.item.id}"]`);
  const details = processRow.locator('details');
  if (await details.count()) {
    await details.evaluateAll((nodes) => {
      nodes.forEach((node) => {
        (node as HTMLDetailsElement).open = true;
      });
    });
  }
  const stepsSummary = processRow.locator('summary', { hasText: 'Tasks' });
  if (await stepsSummary.count()) await stepsSummary.click();
  const workLink = processRow.getByRole('link', { name: label, exact: true });
  await expect(workLink).toBeVisible();
  await expect(workLink).toHaveAttribute('href', url);

  await removeReleaseChecks(page);
});
