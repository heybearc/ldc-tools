import { NextResponse } from 'next/server';
import { mailGatewayConfigured, mailGatewayFrom } from '@/lib/mail-gateway';

export const dynamic = 'force-dynamic';

export async function GET() {
  const from = mailGatewayFrom();
  return NextResponse.json({
    success: true,
    config: {
      provider: 'CLOUDIGAN_MAIL',
      configured: mailGatewayConfigured(),
      gatewayUrl: process.env.MAIL_GATEWAY_URL || 'https://mail.cloudigan.net',
      fromEmail: from.fromEmail,
      fromName: from.fromName,
      replyTo: from.replyTo,
    },
  });
}

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      message: 'LDC Tools mail is sent through Cloudigan Mail. The shared mailbox is set on the server.',
    },
    { status: 400 },
  );
}
