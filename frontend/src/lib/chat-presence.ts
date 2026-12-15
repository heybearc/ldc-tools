import { prisma } from '@/lib/prisma';
import {
  effectivePresence,
  parsePresenceChoice,
  type PresenceView,
} from '@/lib/chat-presence-view';

export {
  effectivePresence,
  parsePresenceChoice,
  PRESENCE_CHOICES,
  PRESENCE_LABEL,
  type PresenceChoice,
  type PresenceState,
  type PresenceView,
} from '@/lib/chat-presence-view';

async function workingUserIds(groupId: string, userIds: string[]) {
  const working = new Set<string>();
  if (userIds.length === 0) return working;
  const items = await prisma.workItem.findMany({
    where: {
      constructionGroupId: groupId,
      status: 'OPEN',
      startedAt: { not: null },
      OR: [
        { assigneeId: { in: userIds } },
        { assigneeRows: { some: { userId: { in: userIds } } } },
      ],
    },
    select: { assigneeId: true, assigneeRows: { select: { userId: true } } },
  });
  const wanted = new Set(userIds);
  for (const item of items) {
    if (item.assigneeId && wanted.has(item.assigneeId)) working.add(item.assigneeId);
    for (const row of item.assigneeRows) {
      if (wanted.has(row.userId)) working.add(row.userId);
    }
  }
  return working;
}

export async function touchPresence(userId: string) {
  const now = new Date();
  await prisma.chatPresence.upsert({
    where: { userId },
    create: { userId, lastActiveAt: now },
    update: { lastActiveAt: now },
  });
}

export async function savePresence(userId: string, input: { choice?: unknown; message?: unknown }) {
  const choice = input.choice === undefined ? undefined : parsePresenceChoice(input.choice);
  if (input.choice !== undefined && !choice) return { error: 'Choose a status' as const };
  let message: string | null | undefined;
  if (input.message !== undefined) {
    if (input.message !== null && typeof input.message !== 'string') return { error: 'Status note must be text' as const };
    const text = (input.message || '').trim();
    if (text.length > 80) return { error: 'Keep the status note under 80 characters' as const };
    message = text || null;
  }
  const now = new Date();
  await prisma.chatPresence.upsert({
    where: { userId },
    create: {
      userId,
      choice: choice || 'AUTO',
      message: message ?? null,
      lastActiveAt: now,
    },
    update: {
      lastActiveAt: now,
      ...(choice ? { choice } : {}),
      ...(message !== undefined ? { message } : {}),
    },
  });
  return { ok: true as const };
}

export async function presenceForUsers(groupId: string, userIds: string[]) {
  const ids = Array.from(new Set(userIds.filter(Boolean)));
  const [rows, working] = await Promise.all([
    ids.length === 0 ? Promise.resolve([]) : prisma.chatPresence.findMany({ where: { userId: { in: ids } } }),
    workingUserIds(groupId, ids),
  ]);
  const byId = new Map(rows.map((row) => [row.userId, row]));
  const now = new Date();
  const views = new Map<string, PresenceView>();
  for (const id of ids) {
    const row = byId.get(id);
    views.set(id, effectivePresence({
      choice: row?.choice,
      message: row?.message,
      lastActiveAt: row?.lastActiveAt,
      working: working.has(id),
      now,
    }));
  }
  return views;
}

export async function presenceForUser(groupId: string, userId: string) {
  const views = await presenceForUsers(groupId, [userId]);
  return views.get(userId) || effectivePresence({});
}

export async function omitDoNotDisturb(groupId: string, userIds: string[]) {
  if (userIds.length === 0) return userIds;
  const views = await presenceForUsers(groupId, userIds);
  return userIds.filter((id) => views.get(id)?.state !== 'DO_NOT_DISTURB');
}
