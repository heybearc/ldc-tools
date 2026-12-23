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

test('starting a process lists one claimable process, not its steps', async ({ page }) => {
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
  expect(Array.isArray(processes.templates)).toBeTruthy();
  expect(typeof processes.canPost).toBe('boolean');

  await page.goto('/processes');
  await expect(page.getByRole('heading', { name: 'Processes', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Processes' }).first()).toBeVisible();
  if (processes.canPost) {
    await expect(page.getByPlaceholder('Monthly safety walk')).toHaveCount(0);
    await page.getByRole('button', { name: 'Add process' }).click();
    await expect(page.getByPlaceholder('Monthly safety walk')).toBeVisible();
    await page.getByRole('button', { name: 'Add process' }).click();
    await expect(page.getByPlaceholder('Monthly safety walk')).toHaveCount(0);
  }

  const empty = await page.request.post('/api/v1/processes', { data: { name: 'QA empty', steps: [] } });
  if (!processes.canPost) {
    expect(empty.status()).toBe(403);
    return;
  }
  expect(empty.status()).toBe(400);

  const stamp = Date.now();
  const name = `Release check process ${stamp}`;
  const first = `QA step one ${stamp}`;
  const second = `QA step two ${stamp}`;
  const projectId = processes.projects?.[0]?.id || null;
  const created = await page.request.post('/api/v1/processes', {
    data: {
      name,
      purpose: 'Check the drawings before work starts.',
      appliesTo: projectId ? 'PROJECT' : 'TEAM',
      cadence: projectId ? 'ONCE' : 'MONTHLY',
      steps: [
        { title: first, detail: 'Open the file.', explanation: 'Use the current drawing.' },
        { title: second, detail: 'Send the note.', explanation: 'Copy the requestor.' },
      ],
    },
  });
  expect(created.status()).toBe(201);
  const template = await created.json();
  expect(template.status).toBe('DRAFT');

  const custom = await page.request.post('/api/v1/processes', {
    data: {
      name: `QA custom ${stamp}`,
      appliesTo: 'TEAM',
      cadence: 'CUSTOM',
      steps: [{ title: `QA custom task ${stamp}`, detail: 'Walk the site.' }],
    },
  });
  expect(custom.status()).toBe(400);
  const customOk = await page.request.post('/api/v1/processes', {
    data: {
      name: `QA custom ${stamp}`,
      appliesTo: 'TEAM',
      cadence: 'CUSTOM',
      customEvery: 10,
      customUnit: 'DAY',
      steps: [{ title: `QA custom task ${stamp}`, detail: 'Walk the site.' }],
    },
  });
  expect(customOk.status()).toBe(201);
  const customTemplate = await customOk.json();
  expect(customTemplate.status).toBe('DRAFT');
  expect(customTemplate.cadence).toBe('CUSTOM');

  const blocked = await page.request.post(`/api/v1/processes/${template.id}/start`, {
    data: { projectId },
  });
  expect(blocked.status()).toBe(400);
  const published = await page.request.post(`/api/v1/processes/${template.id}/publish`, {
    data: { publish: true },
  });
  expect(published.ok()).toBeTruthy();

  const started = await page.request.post(`/api/v1/processes/${template.id}/start`, {
    data: { projectId },
  });
  expect(started.status()).toBe(201);
  const run = await started.json();
  expect(run.item.title).toBe(name);
  expect(run.item.steps).toHaveLength(2);
  expect(run.item.claimable).toBe(true);

  const heading = await revealWork(page, name);
  const processRow = page.locator(`article[data-work-id="${run.item.id}"]`);
  await expect(heading).toBeVisible();
  const details = processRow.locator('details');
  if (await details.count()) {
    await details.evaluateAll((nodes) => {
      nodes.forEach((node) => {
        (node as HTMLDetailsElement).open = true;
      });
    });
  }
  await expect(page.getByRole('heading', { name: first })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: second })).toHaveCount(0);
  const stepsSummary = processRow.locator('summary', { hasText: 'Tasks' });
  if (await stepsSummary.count()) await stepsSummary.click();
  await expect(processRow.getByText(first)).toBeVisible();
  await expect(processRow.getByText('Use the current drawing.')).toBeVisible();
  await expect(processRow.getByText(second)).toBeVisible();

  const claim = await page.request.post(`/api/v1/work-items/${run.item.id}/claim`);
  if (!claim.ok()) {
    expect((await claim.json()).error).toBe('This work is already assigned');
  }
  const began = await page.request.patch(`/api/v1/work-items/${run.item.id}`, { data: { start: true } });
  expect(began.ok()).toBeTruthy();
  const done = await page.request.patch(`/api/v1/work-items/${run.item.id}`, { data: { status: 'DONE' } });
  expect(done.ok()).toBeTruthy();
  const finished = await done.json();
  expect(finished.status).toBe('DONE');
  expect(finished.completedAt).toBeTruthy();

  await removeReleaseChecks(page);
  const after = await page.request.get('/api/v1/processes');
  expect(after.ok()).toBeTruthy();
  const names = ((await after.json()).templates || []).map((template: { name: string }) => template.name);
  expect(names).not.toContain(name);
});
