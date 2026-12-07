import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { replaceTemporaryPassword } from '@/lib/password-reset';
import { signInForMobile } from '@/lib/mobile-session';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    const currentPassword = String(body.currentPassword || '');
    const password = String(body.password || '');
    if (!email || !currentPassword || !password) {
      return NextResponse.json({ error: 'Email and both passwords are required' }, { status: 400 });
    }
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true, mustChangePassword: true },
    });
    if (!existing?.passwordHash || !existing.mustChangePassword) {
      return NextResponse.json({ error: 'Email or password is incorrect' }, { status: 401 });
    }
    const valid = await bcrypt.compare(currentPassword, existing.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Email or password is incorrect' }, { status: 401 });
    }
    const replaced = await replaceTemporaryPassword(existing.id, existing.passwordHash, password);
    if ('error' in replaced) {
      return NextResponse.json({ error: replaced.error }, { status: 400 });
    }
    const user = await signInForMobile(email, password);
    if (!user || 'mustChangePassword' in user) {
      return NextResponse.json({ error: 'Could not sign in with the new password' }, { status: 400 });
    }
    return NextResponse.json({
      token: user.token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
  } catch (error) {
    console.error('Mobile password change error:', error);
    return NextResponse.json({ error: 'Could not save that password' }, { status: 500 });
  }
}
