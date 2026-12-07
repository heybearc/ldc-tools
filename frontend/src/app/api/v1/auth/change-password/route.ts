import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-config';
import { prisma } from '@/lib/prisma';
import { replaceTemporaryPassword } from '@/lib/password-reset';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Sign in again, then choose a new password' }, { status: 401 });
    }
    const body = await request.json().catch(() => ({}));
    const password = String(body.password || '');
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true, mustChangePassword: true },
    });
    if (!user?.passwordHash || !user.mustChangePassword) {
      return NextResponse.json({ error: 'This sign-in does not need a new password' }, { status: 400 });
    }
    const result = await replaceTemporaryPassword(userId, user.passwordHash, password);
    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Change password error:', error);
    return NextResponse.json({ error: 'Could not save that password' }, { status: 500 });
  }
}
