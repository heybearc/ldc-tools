import { omitDoNotDisturb } from '@/lib/chat-presence';
import { prisma } from '@/lib/prisma';
import { personnelInGroup } from '@/lib/project-personnel';
import { sendChatPush } from '@/lib/web-push';
import { canManageChats } from '@/lib/chat-access';
import { chatVisibleTo } from '@/lib/release-check-cleanup';

export type ChatPerson = { id: string; name: string | null; email: string };

export function directKey(userA: string, userB: string) {
  return [userA, userB].sort().join(':');
}

export async function channelForMember(channelId: string, userId: string, constructionGroupId: string) {
  const channel = await prisma.chatChannel.findUnique({ where: { id: channelId } });
  if (!channel || channel.constructionGroupId !== constructionGroupId) return null;
  if (channel.kind === 'DIRECT' && !channel.directKey.split(':').includes(userId)) return null;
  return channel;
}

export async function ensureTeamChannel(constructionGroupId: string) {
  return prisma.chatChannel.upsert({
    where: { constructionGroupId_directKey: { constructionGroupId, directKey: 'team' } },
    create: { constructionGroupId, kind: 'TEAM', directKey: 'team' },
    update: {},
  });
}

export async function chatPeople(constructionGroupId: string): Promise<ChatPerson[]> {
  return personnelInGroup(constructionGroupId);
}

export async function personCanChat(userId: string, constructionGroupId: string) {
  const people = await chatPeople(constructionGroupId);
  return people.some((person) => person.id === userId);
}

export async function groupUserIds(constructionGroupId: string) {
  const people = await chatPeople(constructionGroupId);
  return people.map((person) => person.id);
}

export async function setChannelRead(channelId: string, userId: string, unread: boolean) {
  if (!unread) {
    await prisma.chatRead.upsert({
      where: { channelId_userId: { channelId, userId } },
      create: { channelId, userId },
      update: { readAt: new Date() },
    });
    return 0;
  }

  const latest = await prisma.chatMessage.findFirst({
    where: { channelId, authorId: { not: userId } },
    orderBy: { createdAt: 'desc' },
    select: { createdAt: true },
  });
  if (!latest) return 0;

  const readAt = new Date(latest.createdAt.getTime() - 1);
  await prisma.chatRead.upsert({
    where: { channelId_userId: { channelId, userId } },
    create: { channelId, userId, readAt },
    update: { readAt },
  });
  return prisma.chatMessage.count({
    where: {
      channelId,
      authorId: { not: userId },
      createdAt: { gt: readAt },
    },
  });
}

export async function userCanManageChats(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, adminLevel: true },
  });
  return canManageChats(user?.role, user?.adminLevel);
}

export async function archivedChannelIds(userId: string) {
  const rows = await prisma.chatArchive.findMany({
    where: { userId },
    select: { channelId: true },
  });
  return new Set(rows.map((row) => row.channelId));
}

export async function archiveChannelForUser(channelId: string, userId: string) {
  await prisma.chatArchive.upsert({
    where: { channelId_userId: { channelId, userId } },
    create: { channelId, userId },
    update: { archivedAt: new Date() },
  });
}

export async function restoreChannelForUser(channelId: string, userId: string) {
  await prisma.chatArchive.deleteMany({ where: { channelId, userId } });
}

export type ManagedChatArchive = {
  channelId: string;
  kind: 'TEAM' | 'DIRECT';
  title: string;
  canOpen: boolean;
  latest: { body: string; createdAt: string; authorName: string } | null;
  archives: Array<{ userId: string; name: string | null; email: string; archivedAt: string }>;
};

export async function listManagedArchives(groupId: string, viewerId: string): Promise<ManagedChatArchive[]> {
  const [rows, people] = await Promise.all([
    prisma.chatArchive.findMany({
      where: { channel: { constructionGroupId: groupId } },
      include: {
        user: { select: { id: true, name: true, email: true } },
        channel: {
          include: {
            messages: {
              where: chatVisibleTo(viewerId),
              orderBy: { createdAt: 'desc' },
              take: 1,
              include: { author: { select: { name: true, email: true } } },
            },
          },
        },
      },
      orderBy: { archivedAt: 'desc' },
    }),
    chatPeople(groupId),
  ]);

  const grouped = new Map<string, typeof rows>();
  for (const row of rows) {
    const list = grouped.get(row.channelId) || [];
    list.push(row);
    grouped.set(row.channelId, list);
  }

  return Array.from(grouped.values()).map((group) => {
    const channel = group[0].channel;
    const canOpen = channel.kind === 'TEAM' || channel.directKey.split(':').includes(viewerId);
    const ids = channel.kind === 'DIRECT' ? channel.directKey.split(':').filter((id) => id.length > 0) : [];
    const nameOf = (id: string) => {
      const person = people.find((item) => item.id === id);
      return person?.name || person?.email || 'Someone';
    };
    const otherId = ids.find((id) => id !== viewerId);
    const title = channel.kind === 'TEAM'
      ? 'Team chat'
      : canOpen
        ? nameOf(otherId || '')
        : ids.map(nameOf).join(' · ') || 'Direct message';
    const latest = canOpen ? channel.messages[0] || null : null;
    return {
      channelId: channel.id,
      kind: channel.kind,
      title,
      canOpen,
      latest: latest ? {
        body: latest.body,
        createdAt: latest.createdAt.toISOString(),
        authorName: latest.author.name || latest.author.email,
      } : null,
      archives: group.map((row) => ({
        userId: row.user.id,
        name: row.user.name,
        email: row.user.email,
        archivedAt: row.archivedAt.toISOString(),
      })),
    };
  }).sort((a, b) => a.title.localeCompare(b.title));
}

export async function blockedUserIds(userId: string) {
  const rows = await prisma.chatBlock.findMany({
    where: { userId },
    select: { blockedUserId: true },
  });
  return rows.map((row) => row.blockedUserId);
}

export async function notifyChannel(input: {
  channelId: string;
  constructionGroupId: string;
  kind: 'TEAM' | 'DIRECT';
  directKey: string;
  authorId: string;
  authorName: string;
  body: string;
}) {
  let userIds: string[] = [];
  if (input.kind === 'TEAM') {
    userIds = await groupUserIds(input.constructionGroupId);
  } else {
    userIds = input.directKey.split(':').filter(Boolean);
  }
  if (userIds.length > 0) {
    const blocks = await prisma.chatBlock.findMany({
      where: { blockedUserId: input.authorId, userId: { in: userIds } },
      select: { userId: true },
    });
    const blocked = new Set(blocks.map((row) => row.userId));
    userIds = userIds.filter((id) => !blocked.has(id));
  }
  userIds = await omitDoNotDisturb(input.constructionGroupId, userIds);
  await sendChatPush({
    userIds,
    excludeUserId: input.authorId,
    title: input.kind === 'TEAM' ? 'Team chat' : input.authorName,
    body: `${input.authorName}: ${input.body}`,
    url: `/chat?channel=${input.channelId}`,
    constructionGroupId: input.constructionGroupId,
  });
}
