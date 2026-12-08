import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-config';
import { prisma } from '@/lib/prisma';
import { canAccessCG, getCGScope } from '@/lib/cg-scope';
import { chatMessageJson, postChatMessage } from '@/lib/chat-send';

async function loadChannel(id: string, userId: string) {
  const scope = await getCGScope();
  if (!scope?.constructionGroupId) return { error: NextResponse.json({ error: 'No construction group assigned' }, { status: 403 }) };
  const channel = await prisma.chatChannel.findUnique({ where: { id } });
  if (!channel || !canAccessCG(scope, channel.constructionGroupId)) {
    return { error: NextResponse.json({ error: 'Chat not found' }, { status: 404 }) };
  }
  if (channel.kind === 'DIRECT' && !channel.directKey.split(':').includes(userId)) {
    return { error: NextResponse.json({ error: 'Chat not found' }, { status: 404 }) };
  }
  return { channel, scope };
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const loaded = await loadChannel(params.id, session.user.id);
    if ('error' in loaded && loaded.error) return loaded.error;

    const after = request.nextUrl.searchParams.get('after');
    const messages = await prisma.chatMessage.findMany({
      where: {
        channelId: params.id,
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
      messages: messages.map((message) => chatMessageJson(message, message.authorId === session.user.id)),
    });
  } catch (error) {
    console.error('List chat messages error:', error);
    return NextResponse.json({ error: 'Failed to load messages' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const loaded = await loadChannel(params.id, session.user.id);
    if (!('channel' in loaded) || !loaded.channel) return loaded.error;

    const body = await request.json();
    const sent = await postChatMessage({
      channel: loaded.channel,
      authorId: session.user.id,
      authorName: session.user.name || session.user.email || 'Someone',
      body: body.body,
      image: body.image,
    });
    if (!sent.ok) return NextResponse.json({ error: sent.error }, { status: sent.status });
    return NextResponse.json(chatMessageJson(sent.message, true), { status: 201 });
  } catch (error) {
    console.error('Send chat message error:', error);
    return NextResponse.json({ error: 'Failed to send the message' }, { status: 500 });
  }
}
