import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireMobileActor } from '@/lib/mobile-actor';
import { addWorkNote } from '@/lib/work-notes';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const access = await requireMobileActor(request);
    if ('error' in access) return access.error;
    const { actor } = access;
    const body = await request.json().catch(() => ({}));
    const text = typeof body.body === 'string' ? body.body.trim() : '';
    const kind = body.kind === 'HELP' ? 'HELP' : body.kind === 'NOTE' ? 'NOTE' : null;
    if (!kind) return NextResponse.json({ error: 'Choose a note or a request for help' }, { status: 400 });
    if (!text) return NextResponse.json({ error: 'Write a note' }, { status: 400 });
    if (text.length > 4000) return NextResponse.json({ error: 'That note is too long' }, { status: 400 });

    const item = await prisma.workItem.findFirst({
      where: { id: params.id, constructionGroupId: actor.constructionGroupId },
      select: { id: true, constructionGroupId: true, title: true, detail: true },
    });
    if (!item) return NextResponse.json({ error: 'Work item not found' }, { status: 404 });

    const parentId = typeof body.parentId === 'string' && body.parentId ? body.parentId : null;
    const saved = await addWorkNote({
      item,
      authorId: actor.id,
      authorName: actor.name,
      authorEmail: actor.email,
      text,
      kind,
      parentId,
      sendEmail: body.email !== false,
    });
    if ('error' in saved) return NextResponse.json({ error: saved.error }, { status: saved.status });
    return NextResponse.json(saved.note, { status: 201 });
  } catch (error) {
    console.error('Mobile add work note error:', error);
    return NextResponse.json({ error: 'Could not save the note' }, { status: 500 });
  }
}
