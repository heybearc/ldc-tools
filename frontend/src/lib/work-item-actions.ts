import { prisma } from '@/lib/prisma';
import { canEmailAddress } from '@/lib/reachable-email';
import { sendWorkCompletionEmail } from '@/lib/work-completion-email';
import { enteredClaimPool } from '@/lib/work-available-notice';
import { queueWorkAvailable } from '@/lib/work-available-notify';
import { clearWorkAssignees, hasAssignee, userIsAssignee } from '@/lib/work-assignees';

const workSelect = {
  id: true,
  constructionGroupId: true,
  assigneeId: true,
  assigneeRows: { select: { userId: true } },
  status: true,
  title: true,
  detail: true,
  timingKind: true,
  notifyRequestor: true,
  requestorName: true,
  requestorEmail: true,
  claimable: true,
  startedAt: true,
} as const;

export async function loadGroupWork(id: string, constructionGroupId: string) {
  const item = await prisma.workItem.findUnique({ where: { id }, select: workSelect });
  if (!item || item.constructionGroupId !== constructionGroupId) return null;
  return item;
}

export async function applyWorkStatus(input: {
  id: string;
  status: 'OPEN' | 'DONE';
  actorId: string;
  actorName: string;
  personnel: boolean;
  constructionGroupId: string;
}) {
  const item = await loadGroupWork(input.id, input.constructionGroupId);
  if (!item) return { error: 'Work item not found', httpStatus: 404 as const };
  if (input.status !== 'OPEN' && input.status !== 'DONE') {
    return { error: 'Status must be open or done', httpStatus: 400 as const };
  }
  const isAssignee = userIsAssignee(item, input.actorId);
  if (!input.personnel && !isAssignee) {
    return { error: 'Only an admin, overseer, assistant, or the assigned person can update this work', httpStatus: 403 as const };
  }
  if (input.status === 'DONE' && item.status !== 'DONE' && !item.startedAt) {
    return { error: 'Start this work before you finish it', httpStatus: 400 as const };
  }

  const updated = await prisma.workItem.update({
    where: { id: item.id },
    data: {
      status: input.status,
      completedAt: input.status === 'DONE' ? new Date() : null,
      startedAt: input.status === 'DONE' ? item.startedAt : null,
    },
    select: {
      id: true,
      status: true,
      completedAt: true,
      requestorName: true,
      requestorEmail: true,
    },
  });

  let emailSent = false;
  if (input.status === 'DONE' && item.status !== 'DONE' && item.requestorEmail && canEmailAddress(item.requestorEmail, item.notifyRequestor)) {
    try {
      emailSent = await sendWorkCompletionEmail({
        requestorName: item.requestorName,
        requestorEmail: item.requestorEmail,
        title: item.title,
        detail: item.detail,
        completedByName: input.actorName || 'Personnel',
        crewRequest: item.timingKind === 'CREW_REQUEST',
      });
    } catch (emailError) {
      console.error('Work completion email failed:', emailError);
    }
  }

  if (enteredClaimPool(
    { status: item.status, claimable: item.claimable, assigneeId: item.assigneeId },
    { status: input.status, claimable: item.claimable, assigneeId: item.assigneeId },
  )) {
    queueWorkAvailable({
      constructionGroupId: input.constructionGroupId,
      excludeUserId: input.actorId,
      items: [{ id: item.id, title: item.title, detail: item.detail }],
    });
  }

  return {
    id: updated.id,
    status: updated.status,
    completedAt: updated.completedAt?.toISOString() || null,
    requestorName: updated.requestorName,
    requestorEmail: updated.requestorEmail,
    emailSent,
  };
}

export async function startWork(input: {
  id: string;
  actorId: string;
  canRun: boolean;
  constructionGroupId: string;
}) {
  const item = await loadGroupWork(input.id, input.constructionGroupId);
  if (!item) return { error: 'Work item not found', httpStatus: 404 as const };
  if (item.status !== 'OPEN') return { error: 'This work is already finished', httpStatus: 400 as const };
  const isAssignee = userIsAssignee(item, input.actorId);
  if (!input.canRun && !isAssignee) {
    return { error: 'Only an admin, overseer, assistant, or the assigned person can start this work', httpStatus: 403 as const };
  }
  if (item.startedAt) {
    return { id: item.id, startedAt: item.startedAt.toISOString() };
  }
  const updated = await prisma.workItem.update({
    where: { id: item.id },
    data: { startedAt: new Date() },
    select: { id: true, startedAt: true },
  });
  return { id: updated.id, startedAt: updated.startedAt?.toISOString() || null };
}

export async function releaseWorkToPool(input: {
  id: string;
  actorId: string;
  personnel: boolean;
  constructionGroupId: string;
}) {
  const item = await loadGroupWork(input.id, input.constructionGroupId);
  if (!item) return { error: 'Work item not found', httpStatus: 404 as const };
  if (item.status !== 'OPEN') return { error: 'This work is already finished', httpStatus: 400 as const };
  if (!hasAssignee(item)) return { error: 'This work is already in the pool', httpStatus: 400 as const };
  if (!userIsAssignee(item, input.actorId) && !input.personnel) {
    return { error: 'Only the assignee can return this work to the pool', httpStatus: 403 as const };
  }

  await clearWorkAssignees(item.id);
  const updated = await prisma.workItem.update({
    where: { id: item.id },
    data: { assigneeId: null, claimedAt: null, startedAt: null, claimable: true },
    select: { id: true, assigneeId: true, claimable: true },
  });
  queueWorkAvailable({
    constructionGroupId: input.constructionGroupId,
    excludeUserId: input.actorId,
    items: [{ id: item.id, title: item.title, detail: item.detail }],
  });
  return updated;
}

export async function setWorkStepDone(input: {
  workItemId: string;
  stepId: string;
  done: boolean;
  actorId: string;
  personnel: boolean;
  constructionGroupId: string;
}) {
  const step = await prisma.workItemStep.findFirst({
    where: { id: input.stepId, workItemId: input.workItemId },
    select: {
      id: true,
      workItem: {
        select: { constructionGroupId: true, assigneeId: true, status: true, assigneeRows: { select: { userId: true } } },
      },
    },
  });
  if (!step || step.workItem.constructionGroupId !== input.constructionGroupId) {
    return { error: 'Step not found', httpStatus: 404 as const };
  }
  if (step.workItem.status !== 'OPEN') {
    return { error: 'This work is already finished', httpStatus: 400 as const };
  }
  const isAssignee = userIsAssignee(step.workItem, input.actorId);
  if (!input.personnel && !isAssignee) {
    return { error: 'Only Personnel or the assignee can check a step', httpStatus: 403 as const };
  }

  const updated = await prisma.workItemStep.update({
    where: { id: step.id },
    data: { done: input.done },
    select: { id: true, done: true },
  });
  return updated;
}
