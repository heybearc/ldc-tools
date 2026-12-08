import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireMobileActor } from '@/lib/mobile-actor';
import { userCanManageChats } from '@/lib/chat';

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const actorResult = await requireMobileActor(request);
    if ('error' in actorResult) return actorResult.error;
    const { actor } = actorResult;
    if (!(await userCanManageChats(actor.id))) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }
    const channel = await prisma.chatChannel.findUnique({ where: { id: params.id } });
    if (!channel || channel.constructionGroupId !== actor.constructionGroupId) {
      return NextResponse.json({ error: 'Chat not found' }, { status: 404 });
    }
    await prisma.chatChannel.delete({ where: { id: channel.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Mobile delete chat error:', error);
    return NextResponse.json({ error: 'Could not delete the chat. Try again in a moment.' }, { status: 500 });
  }
}
