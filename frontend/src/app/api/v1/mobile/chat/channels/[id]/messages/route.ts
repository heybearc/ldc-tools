import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireMobileActor } from '@/lib/mobile-actor';
import { blockedUserIds, channelForMember } from '@/lib/chat';
import { chatMessageJson, postChatMessage } from '@/lib/chat-send';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const actorResult = await requireMobileActor(request);
    if ('error' in actorResult) return actorResult.error;
    const { actor } = actorResult;
    const channel = await channelForMember(params.id, actor.id, actor.constructionGroupId);
    if (!channel) return NextResponse.json({ error: 'Chat not found' }, { status: 404 });

    const after = request.nextUrl.searchParams.get('after');
    const blocked = await blockedUserIds(actor.id);
    const messages = await prisma.chatMessage.findMany({
      where: {
        channelId: channel.id,
        ...(blocked.length ? { authorId: { notIn: blocked } } : {}),
        ...(after ? { createdAt: { gt: new Date(after) } } : {}),
      },
      orderBy: { createdAt: 'asc' },
      take: 200,
      include: {
        author: { select: { id: true, name: true, email: true } },
        image: { select: { id: true } },
      },
    });
    return NextResponse.json({
      messages: messages.map((message) => chatMessageJson(message, message.authorId === actor.id)),
    });
  } catch (error) {
    console.error('Mobile list messages error:', error);
    return NextResponse.json({ error: 'Could not load messages. Try again in a moment.' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const actorResult = await requireMobileActor(request);
    if ('error' in actorResult) return actorResult.error;
    const { actor } = actorResult;
    const channel = await channelForMember(params.id, actor.id, actor.constructionGroupId);
    if (!channel) return NextResponse.json({ error: 'Chat not found' }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const sent = await postChatMessage({
      channel,
      authorId: actor.id,
      authorName: actor.name || actor.email,
      body: body.body,
      image: body.image,
    });
    if (!sent.ok) return NextResponse.json({ error: sent.error }, { status: sent.status });
    return NextResponse.json(chatMessageJson(sent.message, true), { status: 201 });
  } catch (error) {
    console.error('Mobile send message error:', error);
    return NextResponse.json({ error: 'Could not send the message. Try again in a moment.' }, { status: 500 });
  }
}
