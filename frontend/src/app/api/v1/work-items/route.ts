import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-config';
import { prisma } from '@/lib/prisma';
import { getCGScope, withCGFilter } from '@/lib/cg-scope';
import { activeUserInGroup, assignableUserWhere, canEditWorkItem, canPostWork, canRequestWork, canRunWork, isPersonnelLead, projectInGroup, workRequestFromActor } from '@/lib/work-item-access';
import { dueOnDate, timingLabel, validateWorkItemInput } from '@/lib/work-items';
import { hiddenReleaseCheckProcess, hiddenReleaseCheckWork } from '@/lib/release-check-cleanup';
import { enteredClaimPool } from '@/lib/work-available-notice';
import { queueWorkAvailable } from '@/lib/work-available-notify';
import { queueNewAssignees, replaceWorkAssignees, userIsAssignee } from '@/lib/work-assignees';

export const dynamic = 'force-dynamic';

const itemInclude = {
  assignee: { select: { id: true, name: true, email: true } },
  assigneeRows: {
    orderBy: { assignedAt: 'asc' as const },
    include: { user: { select: { id: true, name: true, email: true } } },
  },
  project: { select: { id: true, name: true } },
  steps: {
    orderBy: { position: 'asc' as const },
    include: { images: { select: { id: true }, orderBy: { position: 'asc' as const } } },
  },
  notes: {
    orderBy: { createdAt: 'asc' as const },
    include: { author: { select: { id: true, name: true, email: true } } },
  },
} as const;

function serialize(item: {
  id: string;
  title: string;
  detail: string;
  explanation: string | null;
  referenceUrl: string | null;
  timingKind: 'DEADLINE' | 'PROJECT_DATE' | 'MONTHLY' | 'YEARLY' | 'PROCESS' | 'CREW_REQUEST' | 'NONE';
  dueOn: Date | null;
  claimable: boolean;
  status: 'OPEN' | 'DONE';
  requestorName: string | null;
  requestorEmail: string | null;
  notifyRequestor?: boolean;
  claimedAt: Date | null;
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  processCadence?: 'ONCE' | 'DAILY' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'CUSTOM' | null;
  processSchedule?: string | null;
  assignee: { id: string; name: string | null; email: string } | null;
  assigneeRows?: Array<{ user: { id: string; name: string | null; email: string } }>;
  project: { id: string; name: string } | null;
  steps?: Array<{
    id: string;
    title: string;
    detail: string;
    explanation: string | null;
    referenceUrl: string | null;
    referenceLabel?: string | null;
    done?: boolean;
    images?: Array<{ id: string }>;
  }>;
  notes?: Array<{
    id: string;
    parentId?: string | null;
    kind: 'NOTE' | 'HELP';
    body: string;
    resolvedAt?: Date | null;
    createdAt: Date;
    author: { id: string; name: string | null; email: string };
  }>;
}, helpUnread = false) {
  const dueOn = item.dueOn ? item.dueOn.toISOString().slice(0, 10) : null;
  return {
    id: item.id,
    title: item.title,
    detail: item.detail,
    explanation: item.explanation,
    referenceUrl: item.referenceUrl,
    timingKind: item.timingKind,
    dueOn,
    timingLabel: timingLabel(item.timingKind, dueOn, item.project?.name || null, item.processCadence, item.processSchedule),
    project: item.project,
    claimable: item.claimable,
    status: item.status,
    assignee: item.assignee,
    assignees: (item.assigneeRows && item.assigneeRows.length > 0
      ? item.assigneeRows.map((row) => row.user)
      : (item.assignee ? [item.assignee] : [])),
    requestorName: item.requestorName,
    requestorEmail: item.requestorEmail,
    notifyRequestor: item.notifyRequestor !== false,
    claimedAt: item.claimedAt?.toISOString() || null,
    startedAt: item.startedAt?.toISOString() || null,
    completedAt: item.completedAt?.toISOString() || null,
    createdAt: item.createdAt.toISOString(),
    steps: (item.steps || []).map((step) => ({
      id: step.id,
      title: step.title,
      detail: step.detail,
      explanation: step.explanation,
      referenceUrl: step.referenceUrl,
      referenceLabel: step.referenceLabel || null,
      done: Boolean(step.done),
      images: (step.images || []).map((image) => ({ id: image.id })),
    })),
    notes: (item.notes || []).map((note) => ({
      id: note.id,
      parentId: note.parentId || null,
      kind: note.kind,
      body: note.body,
      resolvedAt: note.resolvedAt ? note.resolvedAt.toISOString() : null,
      createdAt: note.createdAt.toISOString(),
      author: note.author,
    })),
    helpUnread,
  };
}

function loadAssignLists(constructionGroupId: string) {
  return Promise.all([
    prisma.user.findMany({
      where: assignableUserWhere(constructionGroupId),
      select: { id: true, name: true, email: true },
      orderBy: [{ name: 'asc' }, { email: 'asc' }],
    }),
    prisma.project.findMany({
      where: { constructionGroupId, isActive: true },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]).then(([teammates, projects]) => ({ teammates, projects }));
}

function itemHelpUnread(
  item: {
    assigneeId?: string | null;
    notes?: Array<{ id: string; parentId?: string | null; kind: string; resolvedAt?: Date | null; authorId?: string; createdAt: Date; author: { id: string } }>;
  },
  userId: string,
  isLead: boolean,
  readAt: Date | null,
) {
  const notes = item.notes || [];
  const help = notes.filter((note) => note.kind === 'HELP' && !note.parentId && !note.resolvedAt);
  if (help.length === 0) return false;
  const asked = help.some((note) => note.author.id === userId);
  const assigned = userIsAssignee(item, userId);
  if (!isLead && !asked && !assigned) return false;
  const helpIds = new Set(help.map((note) => note.id));
  const thread = notes.filter((note) => helpIds.has(note.id) || (note.parentId && helpIds.has(note.parentId)));
  return thread.some((note) => note.author.id !== userId && (!readAt || note.createdAt > readAt));
}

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

    const canAssign = await canPostWork(session.user.id, scope);
    const canRequest = canAssign || await canRequestWork(session.user.id, scope);
    const canRun = await canRunWork(session.user.id, scope);
    const groupId = scope.constructionGroupId;
    const [items, assignedLists, processes, lead] = await Promise.all([
      prisma.workItem.findMany({
        where: {
          AND: [
            withCGFilter(scope),
            {
              OR: [
                { timingKind: { not: 'PROCESS' } },
                { processTemplateId: { not: null } },
              ],
            },
            hiddenReleaseCheckWork,
          ],
        },
        include: itemInclude,
        orderBy: [{ status: 'asc' }, { dueOn: 'asc' }, { createdAt: 'desc' }],
      }),
      canAssign || canRequest ? loadAssignLists(groupId) : Promise.resolve(null),
      prisma.processTemplate.findMany({
        where: { ...withCGFilter(scope), isActive: true, status: 'PUBLISHED', ...hiddenReleaseCheckProcess },
        include: { steps: { orderBy: { position: 'asc' } } },
        orderBy: { name: 'asc' },
      }),
      isPersonnelLead(session.user.id, groupId),
    ]);

    const editor = {
      userId: session.user.id,
      userEmail: session.user.email,
      userRole: scope.userRole,
      personnelLead: lead,
    };
    const canEditAny = items.some((item) => canEditWorkItem({
      ...editor,
      createdById: item.createdById,
      requestorEmail: item.requestorEmail,
    }));
    const lists = assignedLists || (canEditAny || canRequest ? await loadAssignLists(groupId) : { teammates: [], projects: [] });
    const { teammates, projects } = lists;
    const reads = await prisma.workHelpRead.findMany({
      where: { userId: session.user.id, workItemId: { in: items.map((item) => item.id) } },
      select: { workItemId: true, readAt: true },
    });
    const readAtByItem = new Map(reads.map((read) => [read.workItemId, read.readAt]));

    return NextResponse.json({
      canAssign,
      canRequest,
      canRun,
      currentUserId: session.user.id,
      items: items.map((item) => ({
        ...serialize(
          item,
          itemHelpUnread(item, session.user.id, lead, readAtByItem.get(item.id) || null),
        ),
        canEdit: canEditWorkItem({
          ...editor,
          createdById: item.createdById,
          requestorEmail: item.requestorEmail,
        }),
      })),
      teammates,
      projects,
      processes: processes.map((process) => ({
        id: process.id,
        name: process.name,
        purpose: process.purpose,
        appliesTo: process.appliesTo,
        cadence: process.cadence,
        customEvery: process.customEvery,
        customUnit: process.customUnit,
        dueRule: process.dueRule,
        status: process.status,
        publishedAt: process.publishedAt ? process.publishedAt.toISOString() : null,
        steps: process.steps.map((step) => ({
          id: step.id,
          title: step.title,
          detail: step.detail,
          explanation: step.explanation,
          referenceUrl: step.referenceUrl,
          referenceLabel: step.referenceLabel || null,
        })),
      })),
    }, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('List work items error:', error);
    return NextResponse.json({ error: 'Failed to load work' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const scope = await getCGScope();
    if (!scope?.constructionGroupId) {
      return NextResponse.json({ error: 'No construction group assigned' }, { status: 403 });
    }

    const canAssign = await canPostWork(session.user.id, scope);
    if (!canAssign && !(await canRequestWork(session.user.id, scope))) {
      return NextResponse.json({ error: 'You cannot add a request' }, { status: 403 });
    }

    const parsed = validateWorkItemInput(await request.json());
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const input = canAssign
      ? parsed.value
      : { ...parsed.value, ...workRequestFromActor(parsed.value, { name: session.user.name || null, email: session.user.email || '' }) };
    if (input.projectId) {
      const project = await projectInGroup(input.projectId, scope.constructionGroupId);
      if (!project) {
        return NextResponse.json({ error: 'That project is not in this construction group' }, { status: 400 });
      }
    }

    for (const assigneeId of input.assigneeIds) {
      const assignee = await activeUserInGroup(assigneeId, scope.constructionGroupId);
      if (!assignee) {
        return NextResponse.json({ error: 'Assignee must be signed in to this construction group' }, { status: 400 });
      }
    }

    const created = await prisma.workItem.create({
      data: {
        constructionGroupId: scope.constructionGroupId,
        title: input.title,
        detail: input.detail,
        explanation: input.explanation,
        referenceUrl: input.referenceUrl,
        timingKind: input.timingKind,
        dueOn: dueOnDate(input.dueOn),
        projectId: input.projectId,
        claimable: input.claimable,
        assigneeId: input.assigneeId,
        status: 'OPEN',
        requestorName: input.requestorName,
        requestorEmail: input.requestorEmail,
        createdById: session.user.id,
      },
      include: itemInclude,
    });

    if (input.assigneeIds.length > 0) {
      await replaceWorkAssignees(created.id, input.assigneeIds);
    }
    if (enteredClaimPool(null, { status: created.status, claimable: created.claimable, assigneeId: input.assigneeId })) {
      queueWorkAvailable({
        constructionGroupId: scope.constructionGroupId,
        excludeUserId: session.user.id,
        items: [{ id: created.id, title: created.title, detail: created.detail }],
      });
    }
    queueNewAssignees({
      constructionGroupId: scope.constructionGroupId,
      actorId: session.user.id,
      previousIds: [],
      nextIds: input.assigneeIds,
      items: [{ id: created.id, title: created.title, detail: created.detail }],
    });

    return NextResponse.json(serialize(created), { status: 201 });
  } catch (error) {
    console.error('Create work item error:', error);
    return NextResponse.json({ error: 'Failed to add work' }, { status: 500 });
  }
}
