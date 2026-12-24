import { test, expect, type Page } from '@playwright/test';
import { removeReleaseChecks } from './cleanup-release-checks';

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

async function ensureGroup(page: Page) {
  const probe = await page.request.get('/api/v1/work-items');
  if (probe.status() !== 403) return probe;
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
  return page.request.get('/api/v1/work-items');
}

async function mobileSession(page: Page, email: string, password: string) {
  const signedIn = await page.request.post('/api/v1/auth/mobile', {
    data: { email, password },
  });
  expect(signedIn.ok()).toBeTruthy();
  const body = await signedIn.json();
  if (body.mustChangePassword) {
    const changed = await page.request.post('/api/v1/auth/mobile/change-password', {
      data: { email, currentPassword: password, password: 'ReleaseMe!2' },
    });
    expect(changed.ok()).toBeTruthy();
    return changed.json();
  }
  expect(body.token).toBeTruthy();
  return body;
}

test('phone My Work stays personal, a saved process can be edited, and request access can be granted', async ({ page }) => {
  await signIn(page);
  const listed = await ensureGroup(page);
  expect(listed.ok()).toBeTruthy();

  const adminMobile = await mobileSession(page, TEST_USER.email, TEST_USER.password);
  const adminAuth = { Authorization: `Bearer ${adminMobile.token}` };

  const stamp = Date.now();
  const otherEmail = `release-other-${stamp}@example.com`;
  const requestEmail = `release-request-${stamp}@example.com`;
  const tempPassword = 'ChangeMe!1';

  const otherCreated = await page.request.post('/api/v1/admin/users', {
    data: { name: 'Release Check Other', email: otherEmail, password: tempPassword, role: 'USER' },
  });
  expect(otherCreated.status()).toBe(201);
  const otherUser = (await otherCreated.json()).user;
  await mobileSession(page, otherEmail, tempPassword);

  const requestCreated = await page.request.post('/api/v1/admin/users', {
    data: { name: 'Release Check Request', email: requestEmail, password: tempPassword, role: 'USER' },
  });
  expect(requestCreated.status()).toBe(201);
  const requestUser = (await requestCreated.json()).user;
  const requestMobile = await mobileSession(page, requestEmail, tempPassword);
  const requestAuth = { Authorization: `Bearer ${requestMobile.token}` };

  const denied = await page.request.post('/api/v1/mobile/work', {
    headers: requestAuth,
    data: {
      title: `Release check denied ${stamp}`,
      detail: 'A person without request access cannot send this.',
      timingKind: 'NONE',
    },
  });
  expect(denied.status()).toBe(403);

  const granted = await page.request.patch(`/api/v1/admin/users/${requestUser.id}`, {
    data: { canRequestWork: true },
  });
  expect(granted.ok()).toBeTruthy();

  const users = await page.request.get('/api/v1/admin/users');
  expect(users.ok()).toBeTruthy();
  const saved = ((await users.json()).users || []).find((user: { id: string }) => user.id === requestUser.id);
  expect(saved?.canRequestWork).toBe(true);

  await page.goto('/admin/users');
  await page.getByPlaceholder('Search by name or email...').fill(requestEmail);
  const row = page.locator('tr').filter({ hasText: requestEmail });
  await expect(row).toBeVisible();
  await row.getByTitle('Edit user').click();
  await expect(page.getByLabel('Can submit requests')).toBeChecked();

  const requestTitle = `Release check request ${stamp}`;
  const requested = await page.request.post('/api/v1/mobile/work', {
    headers: requestAuth,
    data: {
      title: requestTitle,
      detail: 'Please assign this after it is requested.',
      timingKind: 'NONE',
      claimable: true,
      assigneeId: otherUser.id,
    },
  });
  expect(requested.status()).toBe(201);
  const requestId = (await requested.json()).id;

  const afterRequest = await page.request.get('/api/v1/work-items');
  expect(afterRequest.ok()).toBeTruthy();
  const requestItem = ((await afterRequest.json()).items || []).find((item: { id: string }) => item.id === requestId);
  expect(requestItem?.title).toBe(requestTitle);
  expect(requestItem?.claimable).toBe(false);
  expect(requestItem?.assignee).toBeFalsy();
  expect(requestItem?.requestorEmail).toBe(requestEmail);

  const mineTitle = `Release check mine ${stamp}`;
  const otherTitle = `Release check theirs ${stamp}`;
  const mine = await page.request.post('/api/v1/work-items', {
    data: {
      title: mineTitle,
      detail: 'Assigned to the signed-in person.',
      timingKind: 'NONE',
      assigneeId: adminMobile.user.id,
    },
  });
  expect(mine.status()).toBe(201);
  const theirs = await page.request.post('/api/v1/work-items', {
    data: {
      title: otherTitle,
      detail: 'Assigned to someone else.',
      timingKind: 'NONE',
      assigneeId: otherUser.id,
    },
  });
  expect(theirs.status()).toBe(201);

  const home = await page.request.get('/api/v1/mobile/home', { headers: adminAuth });
  expect(home.ok()).toBeTruthy();
  const homeBody = await home.json();
  const workTitles = (homeBody.work || []).map((item: { title: string }) => item.title);
  const assignedTitles = (homeBody.assigned || []).map((item: { title: string }) => item.title);
  expect(workTitles).toContain(mineTitle);
  expect(workTitles).not.toContain(otherTitle);
  expect(assignedTitles).toEqual(workTitles);
  expect(homeBody.canAssign).toBe(true);

  const processName = `Release check phone edit ${stamp}`;
  const createdProcess = await page.request.post('/api/v1/mobile/processes', {
    headers: adminAuth,
    data: {
      name: processName,
      purpose: 'Check the phone edit path.',
      appliesTo: 'TEAM',
      cadence: 'MONTHLY',
      steps: [{ title: `QA first ${stamp}`, detail: 'Open the original step.' }],
    },
  });
  expect(createdProcess.status()).toBe(201);
  const processId = (await createdProcess.json()).id;
  const editedName = `Release check phone edited ${stamp}`;
  const edited = await page.request.patch(`/api/v1/mobile/processes/${processId}`, {
    headers: adminAuth,
    data: {
      name: editedName,
      purpose: 'The saved process was edited from the phone.',
      appliesTo: 'TEAM',
      cadence: 'MONTHLY',
      steps: [{ title: `QA edited ${stamp}`, detail: 'Open the edited step.' }],
    },
  });
  expect(edited.ok()).toBeTruthy();
  const editedBody = await edited.json();
  expect(editedBody.name).toBe(editedName);
  expect(editedBody.steps?.[0]?.title).toBe(`QA edited ${stamp}`);

  const processes = await page.request.get('/api/v1/mobile/processes', { headers: adminAuth });
  expect(processes.ok()).toBeTruthy();
  const names = ((await processes.json()).templates || []).map((template: { name: string }) => template.name);
  expect(names).toContain(editedName);
  expect(names).not.toContain(processName);

  await page.request.delete(`/api/v1/admin/users/${requestUser.id}`);
  await page.request.delete(`/api/v1/admin/users/${otherUser.id}`);
  await removeReleaseChecks(page);
});
