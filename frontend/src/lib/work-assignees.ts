import { prisma } from '@/lib/prisma';
import { queueWorkAssigned } from '@/lib/work-available-notify';
import type { WorkNoticeItem } from '@/lib/work-available-notice';

export type AssigneeRef = {
  assigneeId?: string | null;
  assignees?: Array<{ userId: string }>;
  assigneeRows?: Array<{ userId: string }>;
};

export function assigneeIdList(item: AssigneeRef) {
  const ids = new Set<string>();
  if (item.assigneeId) ids.add(item.assigneeId);
  for (const row of item.assigneeRows || item.assignees || []) ids.add(row.userId);
  return Array.from(ids);
}

export function userIsAssignee(item: AssigneeRef, userId: string) {
  return assigneeIdList(item).includes(userId);
}

export function hasAssignee(item: AssigneeRef) {
  return assigneeIdList(item).length > 0;
}

export function sameAssignees(before: string[], after: string[]) {
  if (before.length !== after.length) return false;
  const next = new Set(after);
  return before.every((id) => next.has(id));
}

export function assignedToUser(userId: string) {
  return {
    OR: [
      { assigneeId: userId },
      { assigneeRows: { some: { userId } } },
    ],
  };
}

export async function projectPersonnelIds(projectId: string) {
  const rows = await prisma.projectPersonnel.findMany({
    where: { projectId },
    select: { userId: true },
  });
  return rows.map((row) => row.userId);
}

export async function replaceWorkAssignees(workItemId: string, userIds: string[]) {
  const unique = Array.from(new Set(userIds.filter(Boolean)));
  await prisma.workAssignee.deleteMany({ where: { workItemId } });
  if (unique.length > 0) {
    await prisma.workAssignee.createMany({
      data: unique.map((userId) => ({ workItemId, userId })),
    });
  }
  await prisma.workItem.update({
    where: { id: workItemId },
    data: { assigneeId: unique[0] || null },
  });
  return unique;
}

export async function clearWorkAssignees(workItemId: string) {
  await prisma.workAssignee.deleteMany({ where: { workItemId } });
}

export function queueNewAssignees(input: {
  constructionGroupId: string;
  actorId: string;
  previousIds: string[];
  nextIds: string[];
  items: WorkNoticeItem[];
}) {
  const previous = new Set(input.previousIds);
  for (const assigneeId of input.nextIds) {
    if (previous.has(assigneeId) || assigneeId === input.actorId) continue;
    queueWorkAssigned({
      constructionGroupId: input.constructionGroupId,
      assigneeId,
      actorId: input.actorId,
      items: input.items,
    });
  }
}
