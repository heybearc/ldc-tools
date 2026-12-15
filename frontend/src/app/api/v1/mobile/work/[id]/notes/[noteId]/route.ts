import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireMobileActor, scopeForActor } from '@/lib/mobile-actor';
import { canRunWork } from '@/lib/work-item-access';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string; noteId: string } },
) {
  try {
    const access = await requireMobileActor(request);
    if ('error' in access) return access.error;
    const { actor } = access;
    const body = await request.json().catch(() => ({}));
    if (body.resolved !== true) {
      return NextResponse.json({ error: 'Choose resolve to close this help request' }, { status: 400 });
    }
    const canRun = await canRunWork(actor.id, scopeForActor(actor));
    if (!canRun) return NextResponse.json({ error: 'Personnel can resolve a help request' }, { status: 403 });

    const item = await prisma.workItem.findFirst({
      where: { id: params.id, constructionGroupId: actor.constructionGroupId },
      select: { id: true },
    });
    if (!item) return NextResponse.json({ error: 'Work item not found' }, { status: 404 });

    const note = await prisma.workNote.findFirst({
      where: { id: params.noteId, workItemId: item.id, kind: 'HELP', parentId: null },
      select: { id: true, resolvedAt: true },
    });
    if (!note) return NextResponse.json({ error: 'That help request was not found' }, { status: 404 });

    const resolvedAt = note.resolvedAt || new Date();
    if (!note.resolvedAt) {
      await prisma.workNote.update({ where: { id: note.id }, data: { resolvedAt } });
    }
    return NextResponse.json({ id: note.id, resolvedAt: resolvedAt.toISOString() });
  } catch (error) {
    console.error('Mobile resolve work help error:', error);
    return NextResponse.json({ error: 'Could not resolve the help request' }, { status: 500 });
  }
}
