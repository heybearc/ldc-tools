import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireMobileActor, scopeForActor } from '@/lib/mobile-actor';
import { activeUserInGroup, canPostWork, canRequestWork, projectInGroup, workRequestFromActor } from '@/lib/work-item-access';
import { dueOnDate, validateWorkItemInput } from '@/lib/work-items';
import { enteredClaimPool } from '@/lib/work-available-notice';
import { queueWorkAvailable } from '@/lib/work-available-notify';
import { queueNewAssignees, replaceWorkAssignees } from '@/lib/work-assignees';

export async function POST(request: NextRequest) {
  try {
    const access = await requireMobileActor(request);
    if ('error' in access) return access.error;
    const { actor } = access;
    const scope = scopeForActor(actor);
    const canAssign = await canPostWork(actor.id, scope);
    if (!canAssign && !(await canRequestWork(actor.id, scope))) {
      return NextResponse.json({ error: 'You cannot add a request' }, { status: 403 });
    }

    const parsed = validateWorkItemInput(await request.json().catch(() => ({})));
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const input = canAssign ? parsed.value : { ...parsed.value, ...workRequestFromActor(parsed.value, actor) };
    if (input.projectId) {
      const project = await projectInGroup(input.projectId, actor.constructionGroupId);
      if (!project) {
        return NextResponse.json({ error: 'That project is not in this construction group' }, { status: 400 });
      }
    }
    for (const assigneeId of input.assigneeIds) {
      const assignee = await activeUserInGroup(assigneeId, actor.constructionGroupId);
      if (!assignee) {
        return NextResponse.json({ error: 'Assignee must be signed in to this construction group' }, { status: 400 });
      }
    }

    const created = await prisma.workItem.create({
      data: {
        constructionGroupId: actor.constructionGroupId,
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
        createdById: actor.id,
      },
      select: { id: true, title: true, detail: true, status: true, claimable: true, assigneeId: true },
    });
    if (input.assigneeIds.length > 0) {
      await replaceWorkAssignees(created.id, input.assigneeIds);
    }
    if (enteredClaimPool(null, { status: created.status, claimable: created.claimable, assigneeId: input.assigneeId })) {
      queueWorkAvailable({
        constructionGroupId: actor.constructionGroupId,
        excludeUserId: actor.id,
        items: [{ id: created.id, title: created.title, detail: created.detail }],
      });
    }
    queueNewAssignees({
      constructionGroupId: actor.constructionGroupId,
      actorId: actor.id,
      previousIds: [],
      nextIds: input.assigneeIds,
      items: [{ id: created.id, title: created.title, detail: created.detail }],
    });
    return NextResponse.json({ id: created.id }, { status: 201 });
  } catch (error) {
    console.error('Mobile create work error:', error);
    return NextResponse.json({ error: 'Could not add the work' }, { status: 500 });
  }
}
