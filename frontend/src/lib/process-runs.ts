import { prisma } from '@/lib/prisma';
import { cadenceLabel, type ProcessCadence, type ProcessCustomUnit } from '@/lib/processes';
import { enteredClaimPool } from '@/lib/work-available-notice';
import { queueWorkAvailable } from '@/lib/work-available-notify';
import { projectPersonnelIds, queueNewAssignees, replaceWorkAssignees } from '@/lib/work-assignees';

export async function setProcessPublished(input: {
  id: string;
  constructionGroupId: string;
  publish: boolean;
}) {
  const template = await prisma.processTemplate.findFirst({
    where: { id: input.id, constructionGroupId: input.constructionGroupId, isActive: true },
    include: { steps: { select: { id: true }, take: 1 } },
  });
  if (!template) return { ok: false as const, status: 404, error: 'Process not found' };
  if (input.publish && template.steps.length === 0) {
    return { ok: false as const, status: 400, error: 'Add at least one task before publishing' };
  }
  const updated = await prisma.processTemplate.update({
    where: { id: template.id },
    data: {
      status: input.publish ? 'PUBLISHED' : 'DRAFT',
      publishedAt: input.publish ? new Date() : null,
    },
    include: { steps: { orderBy: { position: 'asc' }, include: { images: { orderBy: { position: 'asc' } } } } },
  });
  return { ok: true as const, template: updated };
}

export interface ProcessRunStep {
  title: string;
  detail: string;
  explanation: string | null;
  referenceUrl: string | null;
  referenceLabel?: string | null;
  images?: Array<{ mimeType: string; fileData: string }>;
}

export async function createProcessRun(input: {
  constructionGroupId: string;
  createdById: string;
  templateId: string;
  name: string;
  purpose: string | null;
  cadence: ProcessCadence;
  customEvery: number | null;
  customUnit: ProcessCustomUnit | null;
  dueRule?: string | null;
  steps: ProcessRunStep[];
  projectId: string | null;
  assigneeId: string | null;
  claimable: boolean;
}) {
  const chosen = input.assigneeId ? [input.assigneeId] : [];
  const projectPeople = input.projectId ? await projectPersonnelIds(input.projectId) : [];
  const assigneeIds = Array.from(new Set([...chosen, ...projectPeople]));
  const count = input.steps.length;
  const taskLine = count === 1 ? '1 task' : `${count} tasks`;
  const item = await prisma.workItem.create({
    data: {
      constructionGroupId: input.constructionGroupId,
      title: input.name,
      detail: input.purpose || taskLine,
      timingKind: 'PROCESS',
      projectId: input.projectId,
      claimable: input.claimable,
      assigneeId: assigneeIds[0] || null,
      claimedAt: assigneeIds.length > 0 ? new Date() : null,
      status: 'OPEN',
      processTemplateId: input.templateId,
      processCadence: input.cadence,
      processSchedule: cadenceLabel(input.cadence, input.customEvery, input.customUnit, input.dueRule),
      createdById: input.createdById,
      steps: {
        create: input.steps.map((step, index) => ({
          position: index,
          title: step.title,
          detail: step.detail,
          explanation: step.explanation,
          referenceUrl: step.referenceUrl,
          referenceLabel: step.referenceLabel || null,
          ...((step.images || []).length > 0
            ? {
                images: {
                  create: (step.images || []).map((image, position) => ({
                    position,
                    mimeType: image.mimeType,
                    fileData: image.fileData,
                  })),
                },
              }
            : {}),
        })),
      },
    },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      project: { select: { id: true, name: true } },
      steps: { orderBy: { position: 'asc' } },
    },
  });
  if (assigneeIds.length > 0) {
    await replaceWorkAssignees(item.id, assigneeIds);
  }
  if (enteredClaimPool(null, { status: item.status, claimable: item.claimable, assigneeId: assigneeIds[0] || null })) {
    queueWorkAvailable({
      constructionGroupId: input.constructionGroupId,
      excludeUserId: input.createdById,
      items: [{ id: item.id, title: item.title, detail: item.detail }],
    });
  }
  queueNewAssignees({
    constructionGroupId: input.constructionGroupId,
    actorId: input.createdById,
    previousIds: [],
    nextIds: assigneeIds,
    items: [{ id: item.id, title: item.title, detail: item.detail }],
  });
  return { ...item, assigneeIds };
}
