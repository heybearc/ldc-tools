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
  const image = await prisma.chatMessageImage.findUnique({
    where: { id: params.id },
    include: { message: { select: { channel: true } } },
  });
  const channel = image?.message.channel;
  const actor = actorResult.actor;
  if (!image || !channel || channel.constructionGroupId !== actor.constructionGroupId) {
    return NextResponse.json({ error: 'Picture not found' }, { status: 404 });
  }
  if (channel.kind === 'DIRECT' && !channel.directKey.split(':').includes(actor.id)) {
    return NextResponse.json({ error: 'Picture not found' }, { status: 404 });
  }
  return imageJson(image);
}
