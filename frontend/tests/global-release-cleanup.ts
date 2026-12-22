import { request, type FullConfig } from '@playwright/test';

const TEST_USER = {
  email: process.env.TEST_USER_EMAIL || 'admin@test.com',
  password: process.env.TEST_USER_PASSWORD || 'admin123',
};

export default async function globalTeardown(config: FullConfig) {
  const baseURL = config.projects[0]?.use?.baseURL || process.env.BASE_URL || 'http://localhost:3001';
  const api = await request.newContext({ baseURL });
  try {
    const csrf = await api.get('/api/auth/csrf');
    const csrfToken = csrf.ok() ? ((await csrf.json()).csrfToken as string) : '';
    const signedIn = await api.post('/api/auth/callback/credentials', {
      form: {
        csrfToken,
        email: TEST_USER.email,
        password: TEST_USER.password,
        json: 'true',
      },
    });
    if (!signedIn.ok() && signedIn.status() !== 302) return;

    let cleanup = await api.delete('/api/v1/work-items/release-checks');
    if (cleanup.status() === 403) {
      const groups = await api.get('/api/v1/construction-groups');
      if (!groups.ok()) return;
      const body = await groups.json();
      const constructionGroups = body.constructionGroups || [];
      const group = constructionGroups.find((item: { code?: string }) => item.code?.includes('01.12')) || constructionGroups[0];
      if (!group?.id) return;
      const filtered = await api.post('/api/v1/user/set-cg-filter', {
        data: { constructionGroupId: group.id },
      });
      if (!filtered.ok()) return;
      cleanup = await api.delete('/api/v1/work-items/release-checks');
    }
    if (!cleanup.ok() && cleanup.status() !== 401 && cleanup.status() !== 403) {
      throw new Error(`Could not remove release check data (${cleanup.status()})`);
    }
  } finally {
    await api.dispose();
  }
}
