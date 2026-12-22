import { prisma } from '@/lib/prisma';
import { isReleaseCheckEmail } from '@/lib/work-available-notice';

/** Release tests use these titles. They stay out of the work list and the phone app. */
// A missing requestor email must stay visible. SQL treats
// NOT (email = 'qa-crew@example.com') as unknown when email is null.
export const hiddenReleaseCheckWork = {
  AND: [
    { NOT: { title: { startsWith: 'QA ' } } },
    { NOT: { title: { contains: 'QA Volunteer' } } },
    {
      OR: [
        { requestorEmail: null },
        { NOT: { requestorEmail: 'qa-crew@example.com' } },
      ],
    },
  ],
};

export const hiddenReleaseCheckProcess = {
  NOT: { name: { startsWith: 'QA ' } },
};

export const releaseCheckChatWhere = {
  OR: [
    { body: { startsWith: 'QA ' } },
    { body: { startsWith: 'Release check' } },
    { body: { contains: 'ldc-release-' } },
  ],
};

/** Test chat stays visible to the author so a release check can still read it. */
export function chatVisibleTo(viewerId: string) {
  return {
    OR: [
      { authorId: viewerId },
      { NOT: releaseCheckChatWhere },
    ],
  };
}

const releaseCheckUserWhere = {
  OR: [
    { email: { startsWith: 'release-' } },
    { email: { startsWith: 'qa-' } },
    { email: { contains: 'release-check' } },
  ],
};

// Release tests create work, processes, chat, and temporary accounts.
// Cleanup removes that set after a run. Real crew requests stay.
export async function removeReleaseCheckData(constructionGroupId: string) {
  const channels = await prisma.chatChannel.findMany({
    where: { constructionGroupId },
    select: { id: true },
  });
  const channelIds = channels.map((channel) => channel.id);
  const qaMessages = channelIds.length === 0
    ? []
    : await prisma.chatMessage.findMany({
        where: { channelId: { in: channelIds }, ...releaseCheckChatWhere },
        select: { channelId: true },
      });
  const touched = [...new Set(qaMessages.map((message) => message.channelId))];
  const messages = touched.length === 0
    ? { count: 0 }
    : await prisma.chatMessage.deleteMany({
        where: { channelId: { in: touched }, ...releaseCheckChatWhere },
      });
  if (touched.length > 0) {
    await prisma.chatChannel.deleteMany({
      where: { id: { in: touched }, kind: 'DIRECT', messages: { none: {} } },
    });
  }

  const workItems = await prisma.workItem.deleteMany({
    where: {
      constructionGroupId,
      OR: [
        { title: { startsWith: 'QA ' } },
        { title: { startsWith: 'Release check' } },
        { title: { contains: 'QA Volunteer' } },
        { title: { contains: 'Release check volunteer' } },
        { requestorEmail: 'qa-crew@example.com' },
        { requestorEmail: 'release-check@example.com' },
      ],
    },
  });

  const testUsers = await prisma.user.findMany({
    where: releaseCheckUserWhere,
    select: { id: true, email: true, volunteerId: true },
  });
  const volunteerIds = testUsers.map((user) => user.volunteerId).filter((id): id is string => Boolean(id));
  let users = 0;
  for (const user of testUsers) {
    if (!isReleaseCheckEmail(user.email)) continue;
    await prisma.auditLog.updateMany({
      where: { userId: user.id },
      data: { userId: null },
    });
    await prisma.user.delete({ where: { id: user.id } });
    users += 1;
  }

  const volunteers = await prisma.volunteer.deleteMany({
    where: {
      OR: [
        { emailPersonal: { startsWith: 'release-check-directory+' } },
        { emailPersonal: { startsWith: 'release-' } },
        ...(volunteerIds.length ? [{ id: { in: volunteerIds } }] : []),
      ],
    },
  });
  await prisma.directoryContact.deleteMany({
    where: {
      OR: [
        { email: { startsWith: 'release-check-directory+' } },
        { email: { startsWith: 'release-' } },
      ],
    },
  });

  const processes = await prisma.processTemplate.deleteMany({
    where: {
      constructionGroupId,
      OR: [
        { name: { startsWith: 'QA ' } },
        { name: { startsWith: 'Release check' } },
      ],
    },
  });

  return {
    workItems: workItems.count,
    processes: processes.count,
    messages: messages.count,
    users,
    volunteers: volunteers.count,
  };
}
