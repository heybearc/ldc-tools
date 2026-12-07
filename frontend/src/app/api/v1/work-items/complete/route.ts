import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-config';
import { prisma } from '@/lib/prisma';
import { getCGScope } from '@/lib/cg-scope';
import { canRunWork } from '@/lib/work-item-access';
import { sendWorkCompletionEmail } from '@/lib/work-completion-email';
import { canEmailAddress } from '@/lib/reachable-email';
import { assignedToUser } from '@/lib/work-assignees';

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

    const body = await request.json();
    const ids = Array.isArray(body.ids) ? body.ids.filter((id: unknown) => typeof id === 'string' && id) : [];
    if (ids.length === 0) {
      return NextResponse.json({ error: 'Select at least one task' }, { status: 400 });
    }

    const personnel = await canRunWork(session.user.id, scope);
    const openItems = await prisma.workItem.findMany({
      where: {
        id: { in: ids },
        constructionGroupId: scope.constructionGroupId,
        status: 'OPEN',
        ...(personnel ? {} : assignedToUser(session.user.id)),
      },
      select: {
        id: true,
        title: true,
        detail: true,
        timingKind: true,
        notifyRequestor: true,
        requestorName: true,
        requestorEmail: true,
        startedAt: true,
      },
    });
    if (openItems.length === 0) {
      return NextResponse.json({ error: 'You can only finish open work assigned to you' }, { status: 400 });
    }

    const ready = openItems.filter((item) => item.startedAt);
    if (ready.length === 0) {
      return NextResponse.json({ error: 'Start each task before you finish it' }, { status: 400 });
    }

    const completedAt = new Date();
    await prisma.$transaction(ready.map((item) => prisma.workItem.update({
      where: { id: item.id },
      data: { status: 'DONE', completedAt, startedAt: item.startedAt },
    })));

    let emailed = 0;
    let emailFailed = 0;
    for (const item of ready) {
      if (!item.requestorEmail || !canEmailAddress(item.requestorEmail, item.notifyRequestor)) continue;
      try {
        const sent = await sendWorkCompletionEmail({
          requestorName: item.requestorName,
          requestorEmail: item.requestorEmail,
          title: item.title,
          detail: item.detail,
          completedByName: session.user.name || 'Personnel',
          crewRequest: item.timingKind === 'CREW_REQUEST',
        });
        if (sent) emailed += 1;
        else emailFailed += 1;
      } catch (emailError) {
        emailFailed += 1;
        console.error('Work completion email failed:', emailError);
      }
    }

    return NextResponse.json({
      completed: ready.length,
      skipped: openItems.length - ready.length,
      emailed,
      emailFailed,
      completedAt: completedAt.toISOString(),
    });
  } catch (error) {
    console.error('Complete work items error:', error);
    return NextResponse.json({ error: 'Failed to finish the work' }, { status: 500 });
  }
}
