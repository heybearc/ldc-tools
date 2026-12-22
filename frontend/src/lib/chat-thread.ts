import { prisma } from '@/lib/prisma';
import { groupUserIds } from '@/lib/chat';
import { chatMessageJson } from '@/lib/chat-send';
import { receiptForOwnMessage, type ChatReceipt } from '@/lib/chat-receipt';
import { chatVisibleTo } from '@/lib/release-check-cleanup';

const authorSelect = { id: true, name: true, email: true } as const;

type ChannelShape = {
  id: string;
  kind: 'TEAM' | 'DIRECT';
  directKey: string;
  constructionGroupId: string;
};

export async function listChannelThread(input: {
  channel: ChannelShape;
  viewerId: string;
  after: string | null;
  hideAuthorIds?: string[];
}) {
  const afterDate = input.after ? new Date(input.after) : null;
  const afterFilter = afterDate && !Number.isNaN(afterDate.getTime()) ? afterDate : null;
  const hidden = input.hideAuthorIds?.filter(Boolean) || [];
  const where = {
    channelId: input.channel.id,
    ...chatVisibleTo(input.viewerId),
    ...(hidden.length ? { authorId: { notIn: hidden } } : {}),
  };
  const [fetched, reads, people] = await Promise.all([
    prisma.chatMessage.findMany({
      where: {
        ...where,
        ...(afterFilter ? { createdAt: { gt: afterFilter } } : {}),
      },
      orderBy: { createdAt: afterFilter ? 'asc' : 'desc' },
      take: 200,
      include: { author: { select: authorSelect }, image: { select: { id: true } } },
    }),
    prisma.chatRead.findMany({
      where: { channelId: input.channel.id },
      select: { userId: true, readAt: true },
    }),
    input.channel.kind === 'TEAM' ? groupUserIds(input.channel.constructionGroupId) : Promise.resolve([] as string[]),
  ]);
  const messages = afterFilter ? fetched : fetched.slice().reverse();
  const audience = input.channel.kind === 'DIRECT'
    ? input.channel.directKey.split(':').filter(Boolean)
    : people;
  const readStamps = reads.map((read) => ({ userId: read.userId, readAt: read.readAt.toISOString() }));

  function receiptFor(createdAt: string): ChatReceipt {
    return receiptForOwnMessage({
      createdAt,
      viewerId: input.viewerId,
      audienceIds: audience,
      reads: readStamps,
    });
  }

  const listed = messages.map((message) => {
    const mine = message.authorId === input.viewerId;
    const json = chatMessageJson(message, mine);
    return { ...json, receipt: mine ? receiptFor(json.createdAt) : null };
  });

  let receipts = listed
    .filter((message) => message.receipt)
    .map((message) => ({ id: message.id, receipt: message.receipt as ChatReceipt }));

  if (afterFilter) {
    const prior = await prisma.chatMessage.findMany({
      where: { ...where, authorId: input.viewerId, createdAt: { lte: afterFilter } },
      orderBy: { createdAt: 'desc' },
      take: 40,
      select: { id: true, createdAt: true },
    });
    receipts = prior.map((message) => ({
      id: message.id,
      receipt: receiptFor(message.createdAt.toISOString()),
    }));
  }

  return { messages: listed, receipts };
}

export async function audienceCount(channel: ChannelShape, authorId: string) {
  const ids = channel.kind === 'DIRECT'
    ? channel.directKey.split(':').filter(Boolean)
    : await groupUserIds(channel.constructionGroupId);
  return ids.filter((id) => id !== authorId).length;
}
