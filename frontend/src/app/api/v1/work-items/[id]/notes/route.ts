import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-config';
import { prisma } from '@/lib/prisma';
import { canAccessCG, getCGScope } from '@/lib/cg-scope';
import { addWorkNote } from '@/lib/work-notes';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } },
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

    const body = await request.json();
    const text = typeof body.body === 'string' ? body.body.trim() : '';
    const kind = body.kind === 'HELP' ? 'HELP' : body.kind === 'NOTE' ? 'NOTE' : null;
    if (!kind) {
      return NextResponse.json({ error: 'Choose a note or a request for help' }, { status: 400 });
    }
    if (!text) {
      return NextResponse.json({ error: 'Write a note' }, { status: 400 });
    }
    if (text.length > 4000) {
      return NextResponse.json({ error: 'That note is too long' }, { status: 400 });
    }

    const item = await prisma.workItem.findUnique({
      where: { id: params.id },
      select: { id: true, constructionGroupId: true, title: true, detail: true },
    });
    if (!item || !canAccessCG(scope, item.constructionGroupId)) {
      return NextResponse.json({ error: 'Work item not found' }, { status: 404 });
    }

    const parentId = typeof body.parentId === 'string' && body.parentId ? body.parentId : null;
    const saved = await addWorkNote({
      item,
      authorId: session.user.id,
      authorName: session.user.name || null,
      authorEmail: session.user.email || null,
      text,
      kind,
      parentId,
      sendEmail: body.email !== false,
    });
    if ('error' in saved) return NextResponse.json({ error: saved.error }, { status: saved.status });
    return NextResponse.json({
      id: saved.note.id,
      kind: saved.note.kind,
      body: saved.note.body,
      createdAt: saved.note.createdAt,
      author: saved.note.author,
      notified: saved.note.notified,
    }, { status: 201 });
  } catch (error) {
    console.error('Add work note error:', error);
    return NextResponse.json({ error: 'Failed to save the note' }, { status: 500 });
  }
}
