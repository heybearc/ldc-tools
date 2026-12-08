import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-config';
import { prisma } from '@/lib/prisma';
import { canAccessCG, getCGScope } from '@/lib/cg-scope';
import { imageBytes } from '@/lib/image-response';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const scope = await getCGScope();
  if (!scope?.constructionGroupId) return NextResponse.json({ error: 'No construction group assigned' }, { status: 403 });

  const image = await prisma.workItemStepImage.findUnique({
    where: { id: params.id },
    include: { step: { select: { workItem: { select: { constructionGroupId: true } } } } },
  });
  if (!image || !canAccessCG(scope, image.step.workItem.constructionGroupId)) {
    return NextResponse.json({ error: 'Picture not found' }, { status: 404 });
  }
  return imageBytes(image);
}
