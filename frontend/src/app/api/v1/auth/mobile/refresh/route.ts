import { NextRequest, NextResponse } from 'next/server';
import { refreshMobileToken } from '@/lib/mobile-session';

export async function POST(request: NextRequest) {
  try {
    const refreshed = await refreshMobileToken(request.headers.get('authorization'));
    if (!refreshed) {
      return NextResponse.json({ error: 'Sign in again. This session is no longer valid.' }, { status: 401 });
    }
    return NextResponse.json(refreshed);
  } catch (error) {
    console.error('Mobile session refresh error:', error);
    return NextResponse.json({ error: 'Could not stay signed in' }, { status: 500 });
  }
}
