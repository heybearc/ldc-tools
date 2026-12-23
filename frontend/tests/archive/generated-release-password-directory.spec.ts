import { test, expect, type Page } from '@playwright/test';
import { removeReleaseChecks } from '../release-gate/cleanup-release-checks';

const TEST_USER = {
  email: process.env.TEST_USER_EMAIL || 'admin@test.com',
  password: process.env.TEST_USER_PASSWORD || 'admin123',
};

async function signIn(page: Page, email = TEST_USER.email, password = TEST_USER.password) {
  await page.goto('/auth/signin');
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL((url) => !url.pathname.startsWith('/auth/signin'), { timeout: 15000 });
}

async function ensureGroup(page: Page) {
  let probe = await page.request.get('/api/v1/work-items');
  if (probe.status() === 403) {
    const groups = await page.request.get('/api/v1/construction-groups');
    expect(groups.ok()).toBeTruthy();
    const body = await groups.json();
    const group = (body.constructionGroups || []).find((item: { code?: string }) => item.code?.includes('01.12')) || body.constructionGroups?.[0];
    expect(group?.id).toBeTruthy();
    const filtered = await page.request.post('/api/v1/user/set-cg-filter', {
      data: { constructionGroupId: group.id },
    });
    expect(filtered.ok()).toBeTruthy();
    probe = await page.request.get('/api/v1/work-items');
  }
  expect(probe.ok()).toBeTruthy();
  return probe.json();
}

test('a temporary password must be replaced before the app opens', async ({ page }) => {
  await signIn(page);
  const email = `release-temp-${Date.now()}@example.com`;
  const created = await page.request.post('/api/v1/admin/users', {
    data: {
      name: 'Release Temp',
      email,
      password: 'TempPass1',
      role: 'USER',
    },
  });
  expect(created.status()).toBe(201);

  await page.context().clearCookies();
  await signIn(page, email, 'TempPass1');
  await expect(page).toHaveURL(/\/auth\/change-password/);
  await expect(page.getByRole('heading', { name: 'Choose a password' })).toBeVisible();

  await page.getByLabel('New password').fill('ChosenPass1');
  await page.getByLabel('Confirm password').fill('ChosenPass1');
  await page.getByRole('button', { name: 'Save password' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/auth/'), { timeout: 15000 });
  await expect(page).not.toHaveURL(/\/auth\/change-password/);

  await page.context().clearCookies();
  await signIn(page);
  await removeReleaseChecks(page);
});

test('directory cards and table change the personnel group, and a contact can be removed', async ({ page }) => {
  await signIn(page);
  await ensureGroup(page);
  const stamp = Date.now();
  const firstName = 'Release';
  const lastName = `Directory${stamp}`;
  const added = await page.request.post('/api/v1/trade-teams/directory', {
    data: {
      scope: 'personnel',
      firstName,
      lastName,
      email: `release-directory-${stamp}@example.com`,
      role: 'PC-Support',
      startDate: new Date().toISOString().slice(0, 10),
    },
  });
  expect(added.status()).toBe(201);

  await page.goto('/trade-teams/overview');
  await expect(page.getByRole('heading', { name: 'Personnel', exact: true })).toBeVisible();
  await page.getByTitle('Table View').click();
  await expect(page.getByRole('columnheader', { name: 'Group', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Personnel', exact: true }).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Personnel', exact: true })).toHaveCount(0);
  await page.getByTitle('Grid View').click();
  await expect(page.getByRole('heading', { name: 'Personnel', exact: true })).toBeVisible();

  await page.getByRole('button', { name: `${firstName} ${lastName}` }).click();
  await expect(page.getByRole('heading', { name: 'Profile' })).toBeVisible();
  await page.getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByRole('heading', { name: 'Profile' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: `${firstName} ${lastName}` })).toHaveCount(0);
  await removeReleaseChecks(page);
});

test('one task can be assigned to more than one person', async ({ page }) => {
  await signIn(page);
  const list = await ensureGroup(page);
  expect(list.canAssign).toBe(true);
  const currentId = list.currentUserId as string;
  expect(currentId).toBeTruthy();
  const email = `release-assign-${Date.now()}@example.com`;
  const createdUser = await page.request.post('/api/v1/admin/users', {
    data: { name: 'Release Assign', email, password: 'TempPass1', role: 'USER' },
  });
  expect(createdUser.status()).toBe(201);
  const second = await createdUser.json();

  const title = `Release check two assignees ${Date.now()}`;
  const created = await page.request.post('/api/v1/work-items', {
    data: { title, detail: 'Release check for two assignees.', timingKind: 'NONE', claimable: false },
  });
  expect(created.status()).toBe(201);
  const item = await created.json();

  const assigned = await page.request.post('/api/v1/work-items/assign', {
    data: { ids: [item.id], assigneeIds: [currentId, second.user.id] },
  });
  expect(assigned.ok()).toBeTruthy();
  expect((await assigned.json()).assigned).toBe(1);

  const refreshed = await page.request.get('/api/v1/work-items');
  expect(refreshed.ok()).toBeTruthy();
  const body = await refreshed.json();
  const found = (body.items || body.workItems || []).find((row: { id: string }) => row.id === item.id);
  const rows = found?.assignees || [];
  expect(rows.map((person: { id: string }) => person.id).sort()).toEqual([currentId, second.user.id].sort());

  const began = await page.request.patch(`/api/v1/work-items/${item.id}`, { data: { start: true } });
  expect(began.ok()).toBeTruthy();
  const done = await page.request.patch(`/api/v1/work-items/${item.id}`, { data: { status: 'DONE' } });
  expect(done.ok()).toBeTruthy();
  await removeReleaseChecks(page);
});
