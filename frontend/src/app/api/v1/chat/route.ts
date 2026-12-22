import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-config';
import { prisma } from '@/lib/prisma';
import { getCGScope } from '@/lib/cg-scope';
import { archivedChannelIds, chatPeople, ensureTeamChannel, userCanManageChats } from '@/lib/chat';
import { presenceForUsers, touchPresence } from '@/lib/chat-presence';
import { getPushConfig } from '@/lib/web-push';
import { chatVisibleTo } from '@/lib/release-check-cleanup';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const scope = await getCGScope();
    if (!scope?.constructionGroupId) {
      return NextResponse.json({ error: 'No construction group assigned' }, { status: 403 });
    }

    const groupId = scope.constructionGroupId;
    await ensureTeamChannel(groupId);
    const [channels, teammates, reads, push, archivedIds, canManage] = await Promise.all([
      prisma.chatChannel.findMany({
        where: { constructionGroupId: groupId },
        include: {
          messages: { where: chatVisibleTo(session.user.id), orderBy: { createdAt: 'desc' }, take: 1, include: { author: { select: { id: true, name: true, email: true } } } },
        },
        orderBy: { createdAt: 'asc' },
      }),
      chatPeople(groupId),
      prisma.chatRead.findMany({
        where: { userId: session.user.id },
        select: { channelId: true, readAt: true },
      }),
      getPushConfig(),
      archivedChannelIds(session.user.id),
      userCanManageChats(session.user.id),
    ]);

    await touchPresence(session.user.id);
    const readAt = new Map(reads.map((read) => [read.channelId, read.readAt]));
    const visible = channels.filter((channel) => (
      channel.kind === 'TEAM' || channel.directKey.split(':').includes(session.user.id)
    ));
    const otherIds = visible.map((channel) => (
      channel.kind === 'DIRECT' ? channel.directKey.split(':').find((id) => id !== session.user.id) || '' : ''
    ));
    const presence = await presenceForUsers(groupId, [
      session.user.id,
      ...teammates.map((person) => person.id),
      ...otherIds,
    ]);
    const unreadCounts = await Promise.all(visible.map(async (channel) => {
      const since = readAt.get(channel.id);
      return prisma.chatMessage.count({
        where: {
          channelId: channel.id,
          authorId: { not: session.user.id },
          ...chatVisibleTo(session.user.id),
          ...(since ? { createdAt: { gt: since } } : {}),
        },
      });
    }));

    return NextResponse.json({
      currentUserId: session.user.id,
      canManage,
      self: presence.get(session.user.id) || null,
      vapidPublicKey: push.publicKey,
      teammates: teammates.filter((person) => person.id !== session.user.id).map((person) => ({
        ...person,
        presence: presence.get(person.id) || null,
      })),
      channels: visible.map((channel, index) => {
        const otherId = channel.kind === 'DIRECT'
          ? channel.directKey.split(':').find((id) => id !== session.user.id) || null
          : null;
        const other = teammates.find((person) => person.id === otherId) || null;
        const latest = channel.messages[0] || null;
        return {
          id: channel.id,
          kind: channel.kind,
          archived: archivedIds.has(channel.id),
          title: channel.kind === 'TEAM' ? 'Team chat' : (other?.name || other?.email || 'Direct message'),
          otherUserId: otherId,
          presence: otherId ? presence.get(otherId) || null : null,
          unread: unreadCounts[index] || 0,
          latest: latest ? {
            body: latest.body,
            createdAt: latest.createdAt.toISOString(),
            authorName: latest.author.name || latest.author.email,
          } : null,
        };
      }).sort((a, b) => (a.kind === b.kind ? a.title.localeCompare(b.title) : a.kind === 'TEAM' ? -1 : 1)),
    });
  } catch (error) {
    console.error('List chat error:', error);
    return NextResponse.json({ error: 'Failed to load chat' }, { status: 500 });
  }
}
