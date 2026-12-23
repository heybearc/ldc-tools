import { test, expect, type Page } from '@playwright/test';
import '../release-gate/cleanup-release-checks';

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
  let probe = await page.request.get('/api/v1/work-items');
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
  probe = await page.request.get('/api/v1/work-items');
  return probe;
}

function crewCsv(id: string, completion: string, volunteer: string) {
  return [
    'ID,Completion time,Your Email,Choose an Action,Your Name,Volunteer Name,Volunteer BA ID (if known),Crew Name,Project Roster Name,Questions or Comments',
    `${id},${completion},release-check@example.com,Add Volunteer to a Crew,Release check requestor,${volunteer},12345,QA-CREW,QA Roster,release check`,
  ].join('\n');
}

test('resolve a help request and import a refreshed crew form by completion time', async ({ page }) => {
  await signIn(page);
  const probe = await ensureGroup(page);
  expect(probe.ok()).toBeTruthy();

  const stamp = Date.now();
  const created = await page.request.post('/api/v1/work-items', {
    data: {
      title: `QA help resolve ${stamp}`,
      detail: 'Release check for resolving help.',
      timingKind: 'NONE',
      claimable: false,
    },
  });
  expect(created.status()).toBe(201);
  const item = await created.json();

  const help = await page.request.post(`/api/v1/work-items/${item.id}/notes`, {
    data: { kind: 'HELP', body: `QA help ${stamp}`, email: false },
  });
  expect(help.status()).toBe(201);
  const helpNote = await help.json();

  const resolved = await page.request.patch(`/api/v1/work-items/${item.id}/notes/${helpNote.id}`, {
    data: { resolved: true },
  });
  expect(resolved.ok()).toBeTruthy();
  const closed = await resolved.json();
  expect(closed.resolvedAt).toBeTruthy();

  const again = await page.request.patch(`/api/v1/work-items/${item.id}/notes/${helpNote.id}`, {
    data: { resolved: true },
  });
  expect(again.ok()).toBeTruthy();

  const volunteer = `QA Volunteer ${stamp}`;
  const firstFile = crewCsv('1', '12/1/26 8:15:03', volunteer);
  const first = await page.request.post('/api/v1/work-items/import', {
    multipart: {
      file: { name: 'crew-update.csv', mimeType: 'text/csv', buffer: Buffer.from(firstFile) },
    },
  });
  expect(first.status()).toBe(200);
  expect((await first.json()).created).toBe(1);

  const duplicate = await page.request.post('/api/v1/work-items/import', {
    multipart: {
      file: { name: 'crew-update.csv', mimeType: 'text/csv', buffer: Buffer.from(firstFile) },
    },
  });
  expect(duplicate.ok()).toBeTruthy();
  expect((await duplicate.json()).created).toBe(0);

  const refreshed = await page.request.post('/api/v1/work-items/import', {
    multipart: {
      file: {
        name: 'crew-update.csv',
        mimeType: 'text/csv',
        buffer: Buffer.from(crewCsv('1', '12/1/26 9:40:11', `${volunteer} again`)),
      },
    },
  });
  expect(refreshed.ok()).toBeTruthy();
  expect((await refreshed.json()).created).toBe(1);
});
