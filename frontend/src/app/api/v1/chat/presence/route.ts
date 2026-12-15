import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-config';
import { getCGScope } from '@/lib/cg-scope';
import { presenceForUser, savePresence, touchPresence } from '@/lib/chat-presence';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const scope = await getCGScope();
    if (!scope?.constructionGroupId) {
      return NextResponse.json({ error: 'No construction group assigned' }, { status: 403 });
    }
    await touchPresence(session.user.id);
    return NextResponse.json(await presenceForUser(scope.constructionGroupId, session.user.id));
  } catch (error) {
    console.error('Chat presence error:', error);
    return NextResponse.json({ error: 'Could not load your status' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const scope = await getCGScope();
    if (!scope?.constructionGroupId) {
      return NextResponse.json({ error: 'No construction group assigned' }, { status: 403 });
    }
    const body = await request.json().catch(() => ({}));
    if (body.choice !== undefined || body.message !== undefined) {
      const saved = await savePresence(session.user.id, body);
      if ('error' in saved) return NextResponse.json({ error: saved.error }, { status: 400 });
    } else {
      await touchPresence(session.user.id);
    }
    return NextResponse.json(await presenceForUser(scope.constructionGroupId, session.user.id));
  } catch (error) {
    console.error('Save chat presence error:', error);
    return NextResponse.json({ error: 'Could not save your status' }, { status: 500 });
  }
}
