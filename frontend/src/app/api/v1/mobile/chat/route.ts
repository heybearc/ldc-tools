import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireMobileActor } from '@/lib/mobile-actor';
import { archivedChannelIds, blockedUserIds, chatPeople, ensureTeamChannel, userCanManageChats } from '@/lib/chat';
import { presenceForUsers, touchPresence } from '@/lib/chat-presence';
import { chatVisibleTo } from '@/lib/release-check-cleanup';

export async function GET(request: NextRequest) {
  try {
    const actorResult = await requireMobileActor(request);
    if ('error' in actorResult) return actorResult.error;
    const { actor } = actorResult;
    const groupId = actor.constructionGroupId;

    await ensureTeamChannel(groupId);
    const blocked = new Set(await blockedUserIds(actor.id));
    const [channels, teammates, reads, archivedIds, canManage] = await Promise.all([
      prisma.chatChannel.findMany({
        where: { constructionGroupId: groupId },
        include: {
          messages: {
            where: chatVisibleTo(actor.id),
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: { author: { select: { id: true, name: true, email: true } } },
          },
        },
        orderBy: { createdAt: 'asc' },
      }),
      chatPeople(groupId),
      prisma.chatRead.findMany({
        where: { userId: actor.id },
        select: { channelId: true, readAt: true },
      }),
      archivedChannelIds(actor.id),
      userCanManageChats(actor.id),
    ]);

    await touchPresence(actor.id);
    const readAt = new Map(reads.map((read) => [read.channelId, read.readAt]));
    const visible = channels.filter((channel) => (
      channel.kind === 'TEAM' || channel.directKey.split(':').includes(actor.id)
    ));
    const hiddenAuthors = Array.from(blocked);
    const unreadCounts = await Promise.all(visible.map(async (channel) => {
      const since = readAt.get(channel.id);
      return prisma.chatMessage.count({
        where: {
          channelId: channel.id,
          AND: [
            { authorId: { not: actor.id } },
            chatVisibleTo(actor.id),
            ...(hiddenAuthors.length ? [{ authorId: { notIn: hiddenAuthors } }] : []),
          ],
          ...(since ? { createdAt: { gt: since } } : {}),
        },
      });
    }));

    const people = teammates.filter((person) => person.id !== actor.id && !blocked.has(person.id));
    const presence = await presenceForUsers(actor.constructionGroupId, [
      actor.id,
      ...people.map((person) => person.id),
      ...visible.map((channel) => (
        channel.kind === 'DIRECT' ? channel.directKey.split(':').find((id) => id !== actor.id) || '' : ''
      )),
    ]);
    return NextResponse.json({
      canManage,
      self: presence.get(actor.id) || null,
      teammates: people.map((person) => ({
        ...person,
        presence: presence.get(person.id) || null,
      })),
      channels: visible.map((channel, index) => {
        const otherId = channel.kind === 'DIRECT'
          ? channel.directKey.split(':').find((id) => id !== actor.id) || null
          : null;
        const other = teammates.find((person) => person.id === otherId) || null;
        const latest = channel.messages[0] || null;
        const latestVisible = latest && !blocked.has(latest.authorId) ? latest : null;
        return {
          id: channel.id,
          kind: channel.kind,
          archived: archivedIds.has(channel.id),
          title: channel.kind === 'TEAM' ? 'Team chat' : (other?.name || other?.email || 'Direct message'),
          otherUserId: otherId,
          presence: otherId ? presence.get(otherId) || null : null,
          unread: unreadCounts[index] || 0,
          latest: latestVisible ? {
            body: latestVisible.body,
            createdAt: latestVisible.createdAt.toISOString(),
            authorName: latestVisible.author.name || latestVisible.author.email,
          } : null,
        };
      }).sort((a, b) => (a.kind === b.kind ? a.title.localeCompare(b.title) : a.kind === 'TEAM' ? -1 : 1)),
    });
  } catch (error) {
    console.error('Mobile list chat error:', error);
    return NextResponse.json({ error: 'Could not load chat. Try again in a moment.' }, { status: 500 });
  }
}
