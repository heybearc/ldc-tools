import assert from 'node:assert/strict';
import test from 'node:test';
import { mailGatewayConfigured, mailGatewayFrom } from './mail-gateway.ts';

test('work mail uses the LDC Tools shared mailbox', () => {
  const previous = {
    url: process.env.MAIL_GATEWAY_URL,
    key: process.env.MAIL_GATEWAY_API_KEY,
    email: process.env.MAIL_GATEWAY_FROM_EMAIL,
    name: process.env.MAIL_GATEWAY_FROM_NAME,
    reply: process.env.MAIL_GATEWAY_REPLY_TO,
  };
  process.env.MAIL_GATEWAY_URL = 'https://mail.cloudigan.net';
  process.env.MAIL_GATEWAY_API_KEY = 'test-key';
  delete process.env.MAIL_GATEWAY_FROM_EMAIL;
  delete process.env.MAIL_GATEWAY_FROM_NAME;
  delete process.env.MAIL_GATEWAY_REPLY_TO;

  assert.equal(mailGatewayConfigured(), true);
  assert.deepEqual(mailGatewayFrom(), {
    fromEmail: 'ldctools@cloudigan.com',
    fromName: 'LDC Tools',
    replyTo: 'ldctools@cloudigan.com',
  });

  process.env.MAIL_GATEWAY_FROM_NAME = 'Region desk';
  assert.equal(mailGatewayFrom().fromName, 'Region desk');

  for (const [name, value] of Object.entries(previous)) {
    const key = name === 'url'
      ? 'MAIL_GATEWAY_URL'
      : name === 'key'
        ? 'MAIL_GATEWAY_API_KEY'
        : name === 'email'
          ? 'MAIL_GATEWAY_FROM_EMAIL'
          : name === 'reply'
            ? 'MAIL_GATEWAY_REPLY_TO'
            : 'MAIL_GATEWAY_FROM_NAME';
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});
