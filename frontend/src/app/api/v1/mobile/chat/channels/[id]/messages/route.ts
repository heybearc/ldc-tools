import { NextRequest, NextResponse } from 'next/server';
import { requireMobileActor } from '@/lib/mobile-actor';
import { blockedUserIds, channelForMember } from '@/lib/chat';
import { chatMessageJson, postChatMessage } from '@/lib/chat-send';
import { freshReceipt } from '@/lib/chat-receipt';
import { audienceCount, listChannelThread } from '@/lib/chat-thread';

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
    const thread = await listChannelThread({
      channel,
      viewerId: actor.id,
      after,
      hideAuthorIds: blocked,
    });
    return NextResponse.json(thread);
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
    const json = chatMessageJson(sent.message, true);
    const others = await audienceCount(channel, actor.id);
    return NextResponse.json({ ...json, receipt: freshReceipt(json.createdAt, others) }, { status: 201 });
  } catch (error) {
    console.error('Mobile send message error:', error);
    return NextResponse.json({ error: 'Could not send the message. Try again in a moment.' }, { status: 500 });
  }
}
