import { NextRequest, NextResponse } from 'next/server';
import { requireMobileActor } from '@/lib/mobile-actor';
import { listManagedArchives, userCanManageChats } from '@/lib/chat';

export async function GET(request: NextRequest) {
  try {
    const actorResult = await requireMobileActor(request);
    if ('error' in actorResult) return actorResult.error;
    const { actor } = actorResult;
    if (!(await userCanManageChats(actor.id))) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }
    const archives = await listManagedArchives(actor.constructionGroupId, actor.id);
    return NextResponse.json({ archives });
  } catch (error) {
    console.error('Mobile list chat archive error:', error);
    return NextResponse.json({ error: 'Could not load the archive. Try again in a moment.' }, { status: 500 });
  }
}
