import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireMobileActor } from '@/lib/mobile-actor';
import { imageJson } from '@/lib/image-response';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const actorResult = await requireMobileActor(request);
  if ('error' in actorResult) return actorResult.error;
  const image = await prisma.workItemStepImage.findUnique({
    where: { id: params.id },
    include: { step: { select: { workItem: { select: { constructionGroupId: true } } } } },
  });
  if (!image || image.step.workItem.constructionGroupId !== actorResult.actor.constructionGroupId) {
    return NextResponse.json({ error: 'Picture not found' }, { status: 404 });
  }
  return imageJson(image);
}
