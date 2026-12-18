function gatewayEnv(name: string): string {
  return (process.env[name] || '').trim();
}

export function mailGatewayConfigured(): boolean {
  return Boolean(gatewayEnv('MAIL_GATEWAY_URL') && gatewayEnv('MAIL_GATEWAY_API_KEY'));
}

export function mailGatewayFrom(): { fromEmail: string; fromName: string; replyTo: string } {
  const fromEmail = gatewayEnv('MAIL_GATEWAY_FROM_EMAIL') || 'ldctools@cloudigan.com';
  return {
    fromEmail,
    fromName: gatewayEnv('MAIL_GATEWAY_FROM_NAME') || 'LDC Tools',
    replyTo: gatewayEnv('MAIL_GATEWAY_REPLY_TO') || fromEmail,
  };
}

async function postMail(input: {
  to: string;
  subject: string;
  text?: string;
  html: string;
  tags?: Record<string, string>;
}): Promise<void> {
  const baseUrl = gatewayEnv('MAIL_GATEWAY_URL').replace(/\/$/, '');
  const apiKey = gatewayEnv('MAIL_GATEWAY_API_KEY');
  if (!baseUrl || !apiKey) {
    throw new Error('Mail gateway is not configured (MAIL_GATEWAY_URL / MAIL_GATEWAY_API_KEY)');
  }

  const from = mailGatewayFrom();
  const response = await fetch(`${baseUrl}/v1/send`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: input.to,
      subject: input.subject,
      html: input.html,
      ...(input.text ? { text: input.text } : {}),
      fromName: from.fromName,
      fromEmail: from.fromEmail,
      replyTo: from.replyTo,
      ...(input.tags ? { tags: input.tags } : { tags: { app: 'ldc-tools' } }),
    }),
  });
  const body = (await response.json().catch(() => ({}))) as { success?: boolean; error?: string };
  if (!response.ok || body.success === false) {
    throw new Error(body.error || `Mail gateway rejected the message (${response.status})`);
  }
}

export async function sendMailGateway(input: {
  to: string | string[];
  subject: string;
  text?: string;
  html: string;
  tags?: Record<string, string>;
}): Promise<number> {
  const recipients = (Array.isArray(input.to) ? input.to : [input.to]).map((value) => value.trim()).filter(Boolean);
  let sent = 0;
  for (const recipient of recipients) {
    await postMail({ ...input, to: recipient });
    sent += 1;
  }
  return sent;
}

/** One message per person, so a group alert does not show everyone else's address. */
export async function sendViaMailGateway(input: {
  to: string[];
  subject: string;
  text: string;
  html: string;
  tags?: Record<string, string>;
}): Promise<number> {
  let sent = 0;

  for (const recipient of input.to) {
    try {
      await postMail({
        to: recipient,
        subject: input.subject,
        html: input.html,
        text: input.text,
        tags: input.tags,
      });
      sent += 1;
    } catch (error) {
      console.error('Mail gateway rejected a work message', error);
    }
  }

  if (sent === 0 && input.to.length > 0) {
    throw new Error('Mail gateway did not accept the work message');
  }
  return sent;
}
