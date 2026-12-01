import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-config';
import { prisma } from '@/lib/prisma';
import { canAccessCG, getCGScope } from '@/lib/cg-scope';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string; noteId: string } },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const scope = await getCGScope();
    if (!scope) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    if (body.resolved !== true) {
      return NextResponse.json({ error: 'Choose resolve to close this help request' }, { status: 400 });
    }

    const item = await prisma.workItem.findUnique({
      where: { id: params.id },
      select: { id: true, constructionGroupId: true },
    });
    if (!item || !canAccessCG(scope, item.constructionGroupId)) {
      return NextResponse.json({ error: 'Work item not found' }, { status: 404 });
    }

    const note = await prisma.workNote.findFirst({
      where: { id: params.noteId, workItemId: item.id, kind: 'HELP', parentId: null },
      select: { id: true, resolvedAt: true },
    });
    if (!note) {
      return NextResponse.json({ error: 'That help request was not found' }, { status: 404 });
    }

    const resolvedAt = note.resolvedAt || new Date();
    if (!note.resolvedAt) {
      await prisma.workNote.update({
        where: { id: note.id },
        data: { resolvedAt },
      });
    }

    return NextResponse.json({ id: note.id, resolvedAt: resolvedAt.toISOString() });
  } catch (error) {
    console.error('Resolve work help error:', error);
    return NextResponse.json({ error: 'Could not resolve the help request' }, { status: 500 });
  }
}
