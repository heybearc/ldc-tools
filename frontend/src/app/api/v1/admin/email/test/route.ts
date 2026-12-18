import { NextRequest, NextResponse } from 'next/server';
import { isDeliverableEmail } from '@/lib/reachable-email';
import { mailGatewayConfigured, mailGatewayFrom, sendMailGateway } from '@/lib/mail-gateway';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const testEmail = String(body.testEmail || '').trim();

    if (!testEmail) {
      return NextResponse.json(
        { success: false, message: 'Test email address is required' },
        { status: 400 },
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(testEmail)) {
      return NextResponse.json(
        { success: false, message: 'Invalid test email format' },
        { status: 400 },
      );
    }

    if (!mailGatewayConfigured()) {
      return NextResponse.json(
        { success: false, message: 'Cloudigan Mail is not configured on this server.' },
        { status: 503 },
      );
    }

    if (!isDeliverableEmail(testEmail)) {
      return NextResponse.json({
        success: true,
        message: `Nothing was sent because ${testEmail} cannot receive mail.`,
      });
    }

    const from = mailGatewayFrom();
    await sendMailGateway({
      to: testEmail,
      subject: 'LDC Tools - Email Configuration Test',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Email Configuration Test</h2>
          <p>This is a test email from LDC Tools. Cloudigan Mail is working.</p>
          <p>From: ${from.fromName} &lt;${from.fromEmail}&gt;</p>
        </div>
      `,
      text: `This is a test email from LDC Tools. Cloudigan Mail is working.\nFrom: ${from.fromName} <${from.fromEmail}>`,
    });

    return NextResponse.json({
      success: true,
      message: `Test email sent successfully to ${testEmail}`,
    });
  } catch (error) {
    console.error('Error sending test email:', error);
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : 'Failed to send test email' },
      { status: 500 },
    );
  }
}
