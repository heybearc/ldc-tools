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

async function taskTitles(page: Page) {
  return page.locator('form').getByPlaceholder('Open the project roster').evaluateAll((inputs) =>
    inputs.map((input) => (input as HTMLInputElement).value),
  );
}

test('creating or editing a process can move a task up or down', async ({ page }) => {
  test.setTimeout(60_000);
  await signIn(page);

  const list = await page.request.get('/api/v1/processes');
  expect(list.ok()).toBeTruthy();
  const processes = await list.json();
  if (!processes.canPost) {
    test.skip(true, 'This account cannot add a process');
  }

  await page.goto('/help/processes');
  await expect(page.getByText('use Move up or Move down to change the order')).toBeVisible();

  const stamp = Date.now();
  const name = `Release check process order ${stamp}`;
  const first = `QA order first ${stamp}`;
  const second = `QA order second ${stamp}`;
  const third = `QA order third ${stamp}`;

  await page.goto('/processes');
  await page.getByRole('button', { name: 'Add process' }).click();
  await page.getByLabel('Name').fill(name);
  await page.getByPlaceholder('Open the project roster').first().fill(first);
  await page.getByRole('button', { name: 'Add task' }).click();
  await page.getByPlaceholder('Open the project roster').nth(1).fill(second);
  await page.getByRole('button', { name: 'Add task' }).click();
  await page.getByPlaceholder('Open the project roster').nth(2).fill(third);

  await page.getByRole('button', { name: 'Move task 3 up' }).click();
  expect(await taskTitles(page)).toEqual([first, third, second]);
  await page.getByRole('button', { name: 'Move task 1 down' }).click();
  expect(await taskTitles(page)).toEqual([third, first, second]);

  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();

  const createdList = await page.request.get('/api/v1/processes');
  expect(createdList.ok()).toBeTruthy();
  const created = ((await createdList.json()).templates || []).find((template: { name: string }) => template.name === name);
  expect(created?.id).toBeTruthy();
  expect((created.steps || []).map((step: { title: string }) => step.title)).toEqual([third, first, second]);

  const card = page.locator('article').filter({ has: page.getByRole('heading', { name, exact: true }) });
  await expect(card.locator('li').nth(0)).toContainText(`1. ${third}`);
  await expect(card.locator('li').nth(1)).toContainText(`2. ${first}`);
  await expect(card.locator('li').nth(2)).toContainText(`3. ${second}`);

  await card.getByRole('button', { name: 'Edit' }).click();
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeVisible();
  expect(await taskTitles(page)).toEqual([third, first, second]);
  await page.getByRole('button', { name: 'Move task 3 up' }).click();
  expect(await taskTitles(page)).toEqual([third, second, first]);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('button', { name: 'Save changes' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  await expect(card.locator('li').nth(0)).toContainText(`1. ${third}`);
  await expect(card.locator('li').nth(1)).toContainText(`2. ${second}`);
  await expect(card.locator('li').nth(2)).toContainText(`3. ${first}`);

  const updatedList = await page.request.get('/api/v1/processes');
  const updated = ((await updatedList.json()).templates || []).find((template: { name: string }) => template.name === name);
  expect((updated.steps || []).map((step: { title: string }) => step.title)).toEqual([third, second, first]);

  const started = await page.request.post(`/api/v1/processes/${created.id}/publish`, { data: { publish: true } });
  expect(started.ok()).toBeTruthy();
  const run = await page.request.post(`/api/v1/processes/${created.id}/start`, { data: {} });
  expect(run.status()).toBe(201);
  const item = await run.json();
  expect((item.item.steps || []).map((step: { title: string }) => step.title)).toEqual([third, second, first]);

  await revealWork(page, name);
  const processRow = page.locator(`article[data-work-id="${item.item.id}"]`);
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
  await expect(processRow.getByRole('checkbox', { name: `1. ${third}` })).toBeVisible();
  await expect(processRow.getByRole('checkbox', { name: `2. ${second}` })).toBeVisible();
  await expect(processRow.getByRole('checkbox', { name: `3. ${first}` })).toBeVisible();

  await removeReleaseChecks(page);
});
