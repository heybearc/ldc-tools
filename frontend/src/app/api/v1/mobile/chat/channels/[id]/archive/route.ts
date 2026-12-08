import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireMobileActor } from '@/lib/mobile-actor';
import { archiveChannelForUser, restoreChannelForUser, userCanManageChats } from '@/lib/chat';

async function loadChannel(id: string, groupId: string) {
  const channel = await prisma.chatChannel.findUnique({ where: { id } });
  if (!channel || channel.constructionGroupId !== groupId) return null;
  return channel;
}

function member(channel: { kind: string; directKey: string }, userId: string) {
  return channel.kind === 'TEAM' || channel.directKey.split(':').includes(userId);
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const actorResult = await requireMobileActor(request);
    if ('error' in actorResult) return actorResult.error;
    const { actor } = actorResult;
    const channel = await loadChannel(params.id, actor.constructionGroupId);
    if (!channel || !member(channel, actor.id)) {
      return NextResponse.json({ error: 'Chat not found' }, { status: 404 });
    }
    await archiveChannelForUser(channel.id, actor.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Mobile archive chat error:', error);
    return NextResponse.json({ error: 'Could not archive the chat. Try again in a moment.' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const actorResult = await requireMobileActor(request);
    if ('error' in actorResult) return actorResult.error;
    const { actor } = actorResult;
    const channel = await loadChannel(params.id, actor.constructionGroupId);
    if (!channel) return NextResponse.json({ error: 'Chat not found' }, { status: 404 });
    const body = await request.json().catch(() => ({}));
    const requested = typeof body.userId === 'string' ? body.userId : '';
    const target = requested || actor.id;
    if (target !== actor.id) {
      if (!(await userCanManageChats(actor.id))) {
        return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
      }
    } else if (!member(channel, actor.id)) {
      return NextResponse.json({ error: 'Chat not found' }, { status: 404 });
    }
    await restoreChannelForUser(channel.id, target);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Mobile restore chat error:', error);
    return NextResponse.json({ error: 'Could not restore the chat. Try again in a moment.' }, { status: 500 });
  }
}
