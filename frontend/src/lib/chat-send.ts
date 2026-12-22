import { prisma } from '@/lib/prisma';
import { notifyChannel } from '@/lib/chat';
import { parseImageDataUrl } from '@/lib/image-data';
import { isReleaseCheckChat } from '@/lib/work-available-notice';

const authorSelect = { id: true, name: true, email: true } as const;

export async function postChatMessage(input: {
  channel: { id: string; constructionGroupId: string; kind: 'TEAM' | 'DIRECT'; directKey: string };
  authorId: string;
  authorName: string;
  body: unknown;
  image: unknown;
}) {
  const text = typeof input.body === 'string' ? input.body.trim() : '';
  if (text.length > 4000) return { ok: false as const, status: 400, error: 'That message is too long' };

  let image: { mimeType: string; fileData: string } | null = null;
  if (typeof input.image === 'string' && input.image.trim()) {
    const parsed = parseImageDataUrl(input.image);
    if (!parsed.ok) return { ok: false as const, status: 400, error: parsed.error };
    image = parsed.image;
  }
  if (!text && !image) return { ok: false as const, status: 400, error: 'Write a message or add a picture' };

  const message = await prisma.chatMessage.create({
    data: {
      channelId: input.channel.id,
      authorId: input.authorId,
      body: text,
      ...(image
        ? { image: { create: { mimeType: image.mimeType, fileData: image.fileData } } }
        : {}),
    },
    include: { author: { select: authorSelect }, image: { select: { id: true } } },
  });
  await prisma.chatRead.upsert({
    where: { channelId_userId: { channelId: input.channel.id, userId: input.authorId } },
    create: { channelId: input.channel.id, userId: input.authorId },
    update: { readAt: new Date() },
  });
  if (!isReleaseCheckChat(text)) {
    notifyChannel({
      channelId: input.channel.id,
      constructionGroupId: input.channel.constructionGroupId,
      kind: input.channel.kind,
      directKey: input.channel.directKey,
      authorId: input.authorId,
      authorName: input.authorName,
      body: text || 'Sent a picture',
    }).catch((error) => console.error('Chat push failed:', error));
  }

  return { ok: true as const, message };
}

export function chatMessageJson(
  message: {
    id: string;
    body: string;
    createdAt: Date;
    author: { id: string; name: string | null; email: string };
    image: { id: string } | null;
  },
  mine: boolean,
) {
  return {
    id: message.id,
    body: message.body,
    imageId: message.image?.id || null,
    createdAt: message.createdAt.toISOString(),
    author: message.author,
    mine,
  };
}
