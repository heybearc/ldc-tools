import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { canManageGroup, requireMobileActor } from '@/lib/mobile-actor';
import { processTemplateJson } from '@/lib/processes';
import { prepareProcessTemplate, processStepCreates, processStepsInclude } from '@/lib/process-images';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const access = await requireMobileActor(request);
    if ('error' in access) return access.error;
    const { actor } = access;
    if (!(await canManageGroup(actor))) {
      return NextResponse.json({ error: 'Personnel can edit a process' }, { status: 403 });
    }

    const existing = await prisma.processTemplate.findFirst({
      where: { id: params.id, constructionGroupId: actor.constructionGroupId, isActive: true },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Process not found' }, { status: 404 });
    }

    const parsed = await prepareProcessTemplate(await request.json(), existing.id);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.processStep.deleteMany({ where: { templateId: existing.id } });
      return tx.processTemplate.update({
        where: { id: existing.id },
        data: {
          name: parsed.value.name,
          purpose: parsed.value.purpose,
          appliesTo: parsed.value.appliesTo,
          cadence: parsed.value.cadence,
          customEvery: parsed.value.customEvery,
          customUnit: parsed.value.customUnit,
          dueRule: parsed.value.dueRule,
          steps: {
            create: processStepCreates(parsed.value.steps),
          },
        },
        include: { steps: processStepsInclude },
      });
    });

    return NextResponse.json(processTemplateJson(updated));
  } catch (error) {
    console.error('Mobile update process error:', error);
    return NextResponse.json({ error: 'Could not update the process' }, { status: 500 });
  }
}
