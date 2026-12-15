import { NextRequest, NextResponse } from 'next/server';
import { requireMobileActor } from '@/lib/mobile-actor';
import { presenceForUser, savePresence, touchPresence } from '@/lib/chat-presence';

export async function GET(request: NextRequest) {
  try {
    const access = await requireMobileActor(request);
    if ('error' in access) return access.error;
    await touchPresence(access.actor.id);
    return NextResponse.json(await presenceForUser(access.actor.constructionGroupId, access.actor.id));
  } catch (error) {
    console.error('Mobile chat presence error:', error);
    return NextResponse.json({ error: 'Could not load your status' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const access = await requireMobileActor(request);
    if ('error' in access) return access.error;
    const body = await request.json().catch(() => ({}));
    if (body.choice !== undefined || body.message !== undefined) {
      const saved = await savePresence(access.actor.id, body);
      if ('error' in saved) return NextResponse.json({ error: saved.error }, { status: 400 });
    } else {
      await touchPresence(access.actor.id);
    }
    return NextResponse.json(await presenceForUser(access.actor.constructionGroupId, access.actor.id));
  } catch (error) {
    console.error('Mobile save chat presence error:', error);
    return NextResponse.json({ error: 'Could not save your status' }, { status: 500 });
  }
}
